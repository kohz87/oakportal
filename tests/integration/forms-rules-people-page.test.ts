import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";
import { state } from "./helpers/paged-form-state";
import { ID_NUMBER_MESSAGE } from "@/server/forms/id-number-messages";
let dir: string;
beforeAll(async () => { dir = await mkdtemp("/tmp/zz-rules-store-"); process.env.STORAGE_PATH = dir; process.env.ENCRYPTION_KEY ??= "ab".repeat(32); process.env.APP_PUBLIC_URL = "https://forms.example.test"; });
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: { startsWith: "form:step:ip:" + ip } }, { key: { startsWith: "form:ip:" + ip } }] } });
  await rm(dir, { recursive: true, force: true });
});
const org = { fieldKey: "kind", operator: "equals", value: "company" };
const ind = { fieldKey: "kind", operator: "equals", value: "individual" };
const rows: Row[] = [
  { key: "p1q" }, { key: "p2", type: "PAGE_BREAK", label: "People" },
  { key: "s", type: "PAGE_BREAK", inputType: "repeat_start", label: "People" },
  { key: "kind", type: "SINGLE_CHOICE", options: ["individual", "company"], required: true },
  { key: "role", type: "MULTIPLE_CHOICE", options: ["shareholder", "director"], required: true },
  { key: "stop", type: "PARAGRAPH", validation: { infoStopsProgress: true }, condition: { logic: "and", rules: [org, { logic: "or", rules: [{ fieldKey: "role", operator: "contains", value: "director" }] }] } },
  { key: "nm", required: true },
  { key: "nric", label: "Passport/FIN/NRIC number", required: true, condition: ind },
  { key: "e", type: "PAGE_BREAK", inputType: "repeat_end" },
  { key: "p3", type: "PAGE_BREAK", label: "End" }, { key: "z" },
];
const K = ["kind", "role", "nm", "nric"];
type P = { kind: string; role: string[]; nric?: string };
const fill = (d: FormData, ps: P[]) => { d.set("repeat:s", String(ps.length)); ps.forEach((p, i) => { d.set("answer:kind#" + i, p.kind); p.role.forEach((r) => d.append("answer:role#" + i, r)); d.set("answer:nm#" + i, "ZZ " + i); if (p.nric !== undefined) d.set("answer:nric#" + i, p.nric); }); };
const leaks = (u: URL) => u.href.includes("S1234567");

// Made-up "ZZ UX TEST" people page with the shapes of the incorporation template: a stop notice for a company with Director, an ID box for an individual.
describe("people page, through the real routes", () => {
  const good = { kind: "individual", role: ["shareholder", "director"], nric: "S1234567D" };
  const bad = { ...good, nric: "S1234567A" };
  const wrong = ID_NUMBER_MESSAGE["check-letter"];

  it("lets an individual on, and a company that is only a Shareholder", async () => {
    const made = await makeForm("zz-ux-test-people-go", rows);
    const go = (ps: P[]) => post("step", made.publicId, (d) => { page(d, "p2", K, null); fill(d, ps); });
    const one = await go([good]);
    expect(one.searchParams.get("msg")).toBeNull();
    const co = await go([{ kind: "company", role: ["shareholder"] }]);
    expect(co.searchParams.get("msg")).toBeNull();
  });

  it("holds a company with Director, alone or among others, and refuses its submit", async () => {
    const made = await makeForm("zz-ux-test-people-stop", rows);
    const go = (ps: P[], route: "step" | "submit" = "step", extra?: (d: FormData) => void) => post(route, made.publicId, (d) => { page(d, "p2", K, null); fill(d, ps); extra?.(d); });
    const alone = await go([{ kind: "company", role: ["director"] }]);
    expect(alone.searchParams.get("msg")).toBe("stopped");
    const mixed = await go([good, { kind: "company", role: ["director"] }]);
    expect(mixed.searchParams.get("msg")).toBe("stopped");
    const submit = await go([{ kind: "company", role: ["director"] }], "submit", (d) => d.set("submitToken", "t-zz-rules-1"));
    expect(submit.searchParams.get("msg")).toBe("stopped");
    expect(submit.searchParams.get("page")).toBe("p2");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
  });

  it("gives the check-letter reason under the right person on Continue, Save, Add and Submit, and keeps the number out of the address", async () => {
    const made = await makeForm("zz-ux-test-people-id", rows);
    const go = (route: "step" | "save-draft" | "entries" | "submit", ps: P[], extra?: (d: FormData) => void) => post(route as never, made.publicId, (d) => { page(d, "p2", K, null); fill(d, ps); extra?.(d); });
    const urls = [
      await go("step", [good, bad]),
      await go("save-draft", [bad]),
      await go("entries", [bad], (d) => d.set("entry", "add:s")),
      await go("submit", [bad], (d) => d.set("submitToken", "t-zz-rules-2")),
    ];
    for (const [index, u] of urls.entries()) {
      const errors = (await state(made, u)).fieldErrors;
      expect(errors[index === 0 ? "nric#1" : "nric#0"], "route " + index).toBe(wrong);
      expect(leaks(u)).toBe(false);
    }
  });

  it("says a wrong shape plainly", async () => {
    const made = await makeForm("zz-ux-test-people-shape", rows);
    const u = await post("step", made.publicId, (d) => { page(d, "p2", K, null); fill(d, [{ ...good, nric: "1" }]); });
    expect((await state(made, u)).fieldErrors["nric#0"]).toBe(ID_NUMBER_MESSAGE.invalid);
  });
});

// A stop notice in a section reads a question the page hides: the old answer of that question must not stop the form.
describe("stop notice that reads a hidden answer", () => {
  const sheet: Row[] = [
    { key: "p1", type: "PAGE_BREAK", label: "Start" },
    { key: "a", type: "SINGLE_CHOICE", options: ["yes", "no"] },
    { key: "b", condition: { fieldKey: "a", operator: "equals", value: "yes" } },
    { key: "s", type: "PAGE_BREAK", inputType: "repeat_start", label: "People" },
    { key: "nm" },
    { key: "stop", type: "PARAGRAPH", validation: { infoStopsProgress: true }, condition: { fieldKey: "b", operator: "equals", value: "x" } },
    { key: "e", type: "PAGE_BREAK", inputType: "repeat_end" },
    { key: "p3", type: "PAGE_BREAK", label: "End" }, { key: "z" },
  ];
  const run = async (name: string, a: string) => {
    const made = await makeForm(name, sheet);
    const u = await post("step", made.publicId, (d) => { page(d, "p1", ["a", "b", "nm"], null); d.set("answer:a", a); d.set("answer:b", "x"); d.set("repeat:s", "1"); d.set("answer:nm#0", "ZZ 0"); });
    return { u, made };
  };

  it("does not stop when the answer that showed the question was changed", async () => {
    const { u } = await run("zz-ux-test-hidden-b", "no");
    expect(u.searchParams.get("msg")).toBeNull();
  });

  it("still stops while the question is showing", async () => {
    const { u } = await run("zz-ux-test-shown-b", "yes");
    expect(u.searchParams.get("msg")).toBe("stopped");
  });
});

// A form with one page has no step to hold the person: the submit itself must refuse a company with Director.
describe("one-page form", () => {
  it("refuses the submit of a company with Director, and takes an individual", async () => {
    const flat = rows.filter((r) => !["p2", "p3", "p1q", "z"].includes(r.key));
    const made = await makeForm("zz-ux-test-people-flat", flat);
    const send = (ps: P[], token: string) => post("submit", made.publicId, (d) => { d.set("scope", "all"); fill(d, ps); d.set("submitToken", token); });
    const refused = await send([{ kind: "company", role: ["director"] }], "t-zz-rules-3");
    expect(refused.searchParams.get("msg")).toBe("stopped");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
    const taken = await send([{ kind: "individual", role: ["shareholder", "director"], nric: "S1234567D" }], "t-zz-rules-4");
    expect(taken.searchParams.get("msg")).toBeNull();
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(1);
  });
});
