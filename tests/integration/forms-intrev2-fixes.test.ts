import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { draftOf } from "./helpers/paged-form-draft-of";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";

// The fixes of the second integration review: each posts to the real routes of a made-up published form. No mail, no network.
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-intrev2-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: { startsWith: "form:step:ip:" + ip } }, { key: { startsWith: "form:ip:" + ip } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

const start = (key: string): Row => ({ key, type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors" });
const end = (key: string): Row => ({ key, type: "PAGE_BREAK", inputType: "repeat_end" });
const people = (d: FormData, names: string[], key = "dn") => {
  d.set("repeat:dirs", String(names.length));
  names.forEach((name, index) => d.set("answer:" + key + "#" + index, name));
};

describe("second integration review fixes", () => {
  it("A: the same Remove posted twice moves another page's person choice once", async () => {
    const rows: Row[] = [start("dirs"), { key: "dn" }, end("dirs_end"), { key: "p2", type: "PAGE_BREAK", label: "Signer" }, { key: "who", type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "dn" } }];
    const made = await makeForm("rev2-remove-twice", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["dn"], null); people(d, ["Ann", "Bo", "Cy", "Di"]); });
    const token = one.searchParams.get("draft");
    await post("step", made.publicId, (d) => { page(d, "p2", ["who"], token, "back"); d.set("answer:who", "new-person:2"); });
    const remove = (d: FormData) => { page(d, "", ["dn"], token); people(d, ["Ann", "Bo", "Cy", "Di"]); d.set("entry", "remove:dirs:0"); };
    await post("entries", made.publicId, remove);
    await post("entries", made.publicId, remove);
    expect((await draftOf(token)).answers).toMatchObject({ dn: ["Bo", "Cy", "Di"], who: "new-person:1" });
  });

  it("B: an optional ID number asked again may be left blank, and Continue then goes on", async () => {
    const rows: Row[] = [{ key: "p1", type: "PAGE_BREAK", label: "People" }, start("dirs"), { key: "dn" }, { key: "nric" }, end("dirs_end"), { key: "p2", type: "PAGE_BREAK", label: "End" }, { key: "z" }];
    const made = await makeForm("rev2-optional-id", rows);
    const send = (id: string, token: string | null) => post("step", made.publicId, (d) => { page(d, "p1", ["dn", "nric"], token); d.set("repeat:dirs", "1"); d.set("answer:dn#0", "Ann"); d.set("answer:nric#0", id); });
    const wrong = await send("12", null);
    expect(wrong.searchParams.get("page")).toBe("p1");
    const token = wrong.searchParams.get("draft");
    const blank = await send("", token);
    expect(blank.searchParams.get("page")).toBe("p2");
  });

  it("C: an entry added after a save is sent with the read-only default, and a question that depends on it is not dropped", async () => {
    const rows: Row[] = [
      start("dirs"), { key: "dn" }, { key: "kind", readOnly: true, validation: { defaultValue: "Ordinary" } },
      { key: "extra", condition: { fieldKey: "kind", operator: "equals", value: "Ordinary" } }, end("dirs_end"),
    ];
    const made = await makeForm("rev2-readonly-default", rows);
    const keys = ["dn", "kind", "extra"];
    const one = await post("step", made.publicId, (d) => { page(d, "", keys, null); people(d, ["Ann"]); });
    const token = one.searchParams.get("draft");
    await post("entries", made.publicId, (d) => { page(d, "", keys, token); people(d, ["Ann"]); d.set("entry", "add:dirs"); });
    const done = await post("submit", made.publicId, (d) => {
      page(d, "", keys, token); people(d, ["Ann", "Bo"]); d.set("answer:extra#0", "x0"); d.set("answer:extra#1", "x1");
      d.set("submitToken", "t-" + Math.random().toString(16).slice(2));
    });
    expect(done.searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(submission.answers).toMatchObject({ kind: ["Ordinary", "Ordinary"], extra: ["x0", "x1"] });
  });
});
