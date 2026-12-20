import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { POST as saveDraftPost } from "@/app/(public)/f/[publicId]/save-draft/route";
import { POST as submitPost } from "@/app/(public)/f/[publicId]/submit/route";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { loadFormFields } from "@/server/forms/public/load-form-fields";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { formatChoiceAnswer } from "@/server/forms/choices/format-choice-answer";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { socketIpHeaders } from "./helpers/socket-ip-headers";

// Choice options through the real public post and the database. Every name and value is made up.
const KIND = [
  "plain",
  { value: "other", label: "Other", allowTextInput: true, textInputLabel: "Tell us more" },
  { value: "grp", label: "Group", childSelectionMode: "single", childOptions: [{ value: "c1", label: "Child one" }, { value: "c2", label: "Child two", allowTextInput: true }] },
  { value: "multi", label: "Several", childSelectionMode: "multiple", childOptions: [{ value: "m1", label: "M one" }, { value: "m2", label: "M two" }] },
];
const THINGS = [{ value: "must", label: "Must", requiredSelected: true }, "x", "y"];
const GATED = ["open", { value: "later", label: "Later", condition: { fieldKey: "kind", operator: "equals", value: "plain" } }];

let workspaceId = "";
let formId = "";
let publicId = "";
const workspaces: string[] = [];

beforeAll(async () => {
  const made = await createTestWorkspace(db, "choices");
  workspaceId = made.workspaceId;
  workspaces.push(workspaceId);
  publicId = "ch-" + randomBytes(6).toString("hex");
  const form = await db.form.create({ data: { workspaceId, title: "ZZ UX TEST choices", slug: "zz-" + randomBytes(4).toString("hex"), publicId, status: "PUBLISHED" } });
  formId = form.id;
  const field = (position: number, key: string, type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "DROPDOWN" | "SHORT_TEXT" | "SIGNATURE", extra: Record<string, unknown> = {}) =>
    db.formField.create({ data: { workspaceId, formId, position, key, type, label: key, ...extra } as never });
  await field(1, "kind", "SINGLE_CHOICE", { options: KIND });
  await field(2, "things", "MULTIPLE_CHOICE", { options: THINGS });
  await field(3, "team", "MULTIPLE_CHOICE", { options: ["t1", "t2", "t3"], validation: { minSelectedOptions: 2 } });
  await field(4, "town", "DROPDOWN", { options: ["Aville", "Bville"], validation: { allowCustomOption: true } });
  await field(5, "gated", "SINGLE_CHOICE", { options: GATED });
  await field(6, "follow", "SHORT_TEXT", { condition: { fieldKey: "kind", operator: "equals", value: "other" } });
  const preset = await db.formOptionPreset.create({ data: { workspaceId, name: "ZZ list", normalizedKey: "zz list", options: [{ value: "L1", label: "List one" }, { value: "L2", label: "List two" }], optionCount: 2 } });
  await field(8, "lockgate", "MULTIPLE_CHOICE", { options: [{ value: "lk", label: "Always on", requiredSelected: true, condition: { fieldKey: "kind", operator: "equals", value: "plain" } }, "z"] });
  await field(9, "dropother", "DROPDOWN", { options: [{ value: "o", label: "Other", allowTextInput: true }, "p"] });
  await field(10, "cur", "DROPDOWN", { options: [{ value: "SGD", label: "SGD - Singapore Dollar" }, "Other"], validation: { allowCustomOption: true } });
  await field(11, "curfollow", "SHORT_TEXT", { condition: { fieldKey: "cur", operator: "equals", value: "SGD" } });
  await field(7, "linked", "DROPDOWN", { isRequired: true, options: null, optionPresetId: preset.id });
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const ip = () => "203.0.113." + (1 + Math.floor(Math.random() * 250));
function post(path: string, pairs: [string, string][]): Request {
  const body = new URLSearchParams(pairs).toString();
  return new Request("http://forms.test/f/" + publicId + path, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "content-length": String(Buffer.byteLength(body)), ...socketIpHeaders(ip()) },
    body,
  });
}
const ctxParams = () => ({ params: Promise.resolve({ publicId }) });
// A complete valid base: the required linked list answered, and the minimum of two for the team.
const BASE: [string, string][] = [["answer:linked", "L2"], ["answer:team", "t1"], ["answer:team", "t3"]];

async function submit(extra: [string, string][]) {
  const response = await submitPost(post("/submit", [...BASE, ...extra]), ctxParams());
  const location = new URL(response.headers.get("location") ?? "", "http://forms.test");
  const row = await db.formSubmission.findFirst({ where: { formId }, orderBy: { submittedAt: "desc" } });
  return { done: location.searchParams.get("done") === "1", location, answers: (row?.answers ?? {}) as Record<string, unknown> };
}

describe("choices through the public form", () => {
  it("stores Other text as { value, detailText }, as Oakcloud does", async () => {
    const { done, answers } = await submit([["answer:kind", "other"], ["detail:kind:1", "  Made up detail "], ["answer:follow", "yes"]]);
    expect(done).toBe(true);
    expect(answers.kind).toEqual({ value: "other", detailText: "Made up detail" });
    // A ticked Other option still matches a rule that waits for it, so the follow-up question was kept.
    expect(answers.follow).toBe("yes");
  });

  it("refuses an Other pick with no text", async () => {
    const { done, location } = await submit([["answer:kind", "other"], ["detail:kind:1", "   "]]);
    expect(done).toBe(false);
    expect(location.searchParams.get("msg")).toBe("invalid");
  });

  it("stores a nested single pick under its parent and drops picks under an unticked parent", async () => {
    const { answers } = await submit([["answer:kind", "grp"], ["child:kind:2", "c2"], ["detail:kind:2:1", "Child note"], ["child:kind:3", "m1"]]);
    expect(answers.kind).toEqual({ value: "grp", children: [{ value: "c2", detailText: "Child note" }] });
  });

  it("stores several nested picks", async () => {
    const { answers } = await submit([["answer:kind", "multi"], ["child:kind:3", "m1"], ["child:kind:3", "m2"]]);
    expect(answers.kind).toEqual({ value: "multi", children: ["m1", "m2"] });
  });

  it("adds a locked option the browser did not post, in option order", async () => {
    const { answers } = await submit([["answer:things", "y"], ["answer:kind", "plain"]]);
    expect(answers.things).toEqual(["must", "y"]);
  });

  it("an always-ticked choice whose own rule fails does not block the form, and is left out", async () => {
    const off = await submit([["answer:kind", "other"], ["detail:kind:1", "Made up"], ["answer:lockgate", "z"]]);
    expect(off.done).toBe(true);
    expect(off.answers.lockgate).toEqual(["z"]);
    const on = await submit([["answer:kind", "plain"], ["answer:lockgate", "z"]]);
    expect(on.done).toBe(true);
    expect(on.answers.lockgate).toEqual(["lk", "z"]);
  });

  it("a dropdown choice that carries an Other box submits as a plain pick (the box is never shown there)", async () => {
    const { done, answers } = await submit([["answer:kind", "plain"], ["answer:dropother", "o"]]);
    expect(done).toBe(true);
    expect(answers.dropother).toBe("o");
  });

  it("a rule that waits for a coded value still matches when the person picked its wording in a type-your-own dropdown", async () => {
    const { done, answers } = await submit([["answer:kind", "plain"], ["answer:cur", "SGD - Singapore Dollar"], ["answer:curfollow", "Made up follow"]]);
    expect(done).toBe(true);
    expect(answers.cur).toBe("SGD");
    expect(answers.curfollow).toBe("Made up follow");
  });

  it("refuses an option whose own rule fails, and accepts it when the rule holds", async () => {
    expect((await submit([["answer:kind", "grp"], ["child:kind:2", "c1"], ["answer:gated", "later"]])).done).toBe(false);
    expect((await submit([["answer:kind", "plain"], ["answer:gated", "later"]])).done).toBe(true);
  });

  it("enforces the minimum number of ticks", async () => {
    const response = await submitPost(post("/submit", [["answer:linked", "L1"], ["answer:team", "t1"]]), ctxParams());
    expect(new URL(response.headers.get("location") ?? "", "http://forms.test").searchParams.get("msg")).toBe("invalid");
  });

  it("keeps a dropdown's own typed answer as typed", async () => {
    const { answers } = await submit([["answer:town", "Made up town"]]);
    expect(answers.town).toBe("Made up town");
  });

  it("a question linked to a list (options null) shows the list's choices, validates and is required", async () => {
    const fields = await loadFormFields(makeFormPublicCtx(workspaceId, formId), formId);
    const linked = fields.find((field) => field.key === "linked")!;
    expect(linked.options.map((option) => option.value)).toEqual(["L1", "L2"]);
    expect(linked.isRequired).toBe(true);
    const missing = await submitPost(post("/submit", [["answer:team", "t1"], ["answer:team", "t2"]]), ctxParams());
    expect(new URL(missing.headers.get("location") ?? "", "http://forms.test").searchParams.get("msg")).toBe("invalid");
    const wrong = await submitPost(post("/submit", [["answer:linked", "nope"], ["answer:team", "t1"], ["answer:team", "t2"]]), ctxParams());
    expect(new URL(wrong.headers.get("location") ?? "", "http://forms.test").searchParams.get("msg")).toBe("invalid");
  });

  it("a failed submit keeps the ticks, Other text and nested picks on the draft", async () => {
    const response = await submitPost(
      post("/submit", [["answer:kind", "grp"], ["child:kind:2", "c2"], ["detail:kind:2:1", "Kept note"], ["answer:things", "x"], ["answer:team", "t1"]]),
      ctxParams(),
    );
    const token = new URL(response.headers.get("location") ?? "", "http://forms.test").searchParams.get("draft") ?? "";
    expect(token.length).toBeGreaterThan(20);
    const page = await loadFormPageState({ workspaceId, formId, draft: token, link: null, done: false, msg: null });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.answers.kind).toEqual({ value: "grp", children: [{ value: "c2", detailText: "Kept note" }] });
    expect(page.form.answers.things).toEqual(["must", "x"]);
  });

  it("a wrong choice answer is still kept on the draft, so the person sees their pick marked and can fix it", async () => {
    // "Later" is on offer only after "plain"; picking it after "Group" is wrong, but the pick itself is kept.
    const response = await submitPost(post("/submit", [...BASE, ["answer:kind", "grp"], ["child:kind:2", "c1"], ["answer:gated", "later"]]), ctxParams());
    const token = new URL(response.headers.get("location") ?? "", "http://forms.test").searchParams.get("draft") ?? "";
    const page = await loadFormPageState({ workspaceId, formId, draft: token, link: null, done: false, msg: null });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.answers.gated).toBe("later");
  });

  it("saves a half-finished answer: Other not filled in yet, the minimum not met, a linked list answered", async () => {
    const response = await saveDraftPost(
      post("/save-draft", [["answer:kind", "other"], ["detail:kind:1", ""], ["answer:team", "t1"], ["answer:linked", "L2"]]),
      ctxParams(),
    );
    const location = new URL(response.headers.get("location") ?? "", "http://forms.test");
    expect(location.searchParams.get("msg")).toBe("saved");
    const page = await loadFormPageState({ workspaceId, formId, draft: location.searchParams.get("draft") ?? "", link: null, done: false, msg: null });
    if (page.kind !== "form") throw new Error("expected the form");
    expect(page.form.answers.team).toEqual(["t1"]);
    expect(page.form.answers.linked).toBe("L2");
  });

  it("an answer written the way Oakcloud writes it reads back and displays as Label (detail; child)", () => {
    const options = readFieldOptions(KIND);
    const stored = { value: "grp", detailText: "", children: [{ value: "c2", detailText: "Child note" }] };
    expect(formatChoiceAnswer(stored, options)).toBe("Group (Child two (Child note))");
  });
});
