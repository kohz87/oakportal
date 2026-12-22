import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";

// Company name questions must be checked before a person goes on (NF16). Real posts against the test database, with a
// made-up register row. failMarks makes writing the "seen" mark fail, as a broken database would.
const marks = vi.hoisted(() => ({ fail: false }));
// secondSubmit makes the second call of the one submit path fail, as it would if the form changed between the two.
const submits = vi.hoisted(() => ({ calls: 0, failSecond: false }));
vi.mock("@/server/forms/public/submit-public-form", async (load) => {
  const real = await load<typeof import("@/server/forms/public/submit-public-form")>();
  const { ValidationError } = await import("@/lib/errors");
  return {
    ...real,
    submitPublicForm: (...args: Parameters<typeof real.submitPublicForm>) =>
      submits.failSecond && ++submits.calls === 2 ? Promise.reject(new ValidationError("made up")) : real.submitPublicForm(...args),
  };
});
vi.mock("@/server/forms/name-check/keep-name-checks", async (load) => {
  const real = await load<typeof import("@/server/forms/name-check/keep-name-checks")>();
  return { keepNameChecks: (...args: Parameters<typeof real.keepNameChecks>) => (marks.fail ? Promise.reject(new Error("write failed")) : real.keepNameChecks(...args)) };
});

import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { checkNameCheckRate } from "@/server/forms/name-check/check-name-check-rate";
import { makeNameCheckProof } from "@/server/forms/name-check/make-name-check-proof";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { postResponse, type PostRoute } from "./helpers/paged-form-post-response";

const workspaces: string[] = [];
let storageDir: string;
beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-name-hold-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});
beforeEach(() => {
  marks.fail = false;
  submits.failSecond = false;
  submits.calls = 0;
});

interface Q {
  type: FormFieldType;
  label: string;
  isRequired?: boolean;
}

async function makeForm(tag: string, questions: Q[], settings: Record<string, unknown> = {}) {
  const staff = await makeVaultUser("name-hold-" + tag, [["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"], ["forms", "DELETE"]]);
  workspaces.push(staff.workspaceId);
  await db.acraSyncState.create({ data: { workspaceId: staff.workspaceId, id: "main", collectionLastUpdatedAt: "2026-12-21T04:00:00.000Z", entityCount: 1 } });
  await db.acraEntity.create({
    data: { workspaceId: staff.workspaceId, uen: "2030000401A", entityName: "ZZ UX TEST HARBOUR PTE. LTD.", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-21" },
  });
  const form = await createForm(staff.ctx, { title: "ZZ UX TEST hold " + tag });
  const keys: string[] = [];
  for (const q of questions) keys.push((await addFormField(staff.ctx, { formId: form.id, type: q.type, label: q.label, isRequired: q.isRequired ?? false })).key);
  await publishForm(staff.ctx, form.id);
  const row = await db.form.update({ where: { id: form.id }, data: { settings: settings as never } });
  return { formId: form.id, workspaceId: staff.workspaceId, publicId: row.publicId, keys };
}

async function post(route: PostRoute, publicId: string, values: Record<string, string | File | File[]>, ip?: string): Promise<URL> {
  const res = await postResponse(route, publicId, (data) => {
    for (const [name, value] of Object.entries(values)) {
      for (const one of Array.isArray(value) ? value : [value]) data.append(name, one);
    }
  }, ip);
  expect(res.status).toBe(303);
  return new URL(res.headers.get("location") ?? "", "http://forms.test");
}

const responses = (formId: string) => db.formSubmission.findMany({ where: { formId } });
const draftOf = (token: string | null) => db.formDraft.findUniqueOrThrow({ where: { draftTokenHash: hashFormToken(token ?? "") } });
const NAME: Q = { type: "COMPANY_NAME_CHECK", label: "Proposed name", isRequired: true };

describe("Submit holds an unchecked company name once (real database)", () => {
  it("holds, keeps the answers and the result, then accepts the next press", async () => {
    const f = await makeForm("once", [NAME, { type: "SHORT_TEXT", label: "Your note" }], { saveAndContinue: false });
    const [name, note] = f.keys;
    const values = { submitToken: "tok-once", ["answer:" + name]: "ZZ UX TEST HARBOUR", ["answer:" + note]: "keep me" };
    const held = await post("submit", f.publicId, values);
    expect(held.searchParams.get("msg")).toBe("name-checked");
    expect(await responses(f.formId)).toHaveLength(0);
    const draft = await draftOf(held.searchParams.get("draft"));
    expect(draft.answers).toMatchObject({ [name]: "ZZ UX TEST HARBOUR", [note]: "keep me" });

    const state = await loadFormPageState({ workspaceId: f.workspaceId, formId: f.formId, draft: held.searchParams.get("draft"), link: null, done: false, msg: "name-checked" });
    if (state.kind !== "form") throw new Error("expected the form");
    const shown = state.form.fields.find((field) => field.key === name);
    expect(shown?.nameCheck?.seen).toBe("ZZ UX TEST HARBOUR");
    expect(shown?.nameCheck?.result?.assessment).toBe("IDENTICAL");

    const done = await post("submit", f.publicId, { ...values, draft: held.searchParams.get("draft") ?? "" });
    expect(done.searchParams.get("done")).toBe("1");
    expect(await responses(f.formId)).toHaveLength(1);
    // The same post again (a double tap) shows the thank-you page, not a new hold.
    const again = await post("submit", f.publicId, { ...values, draft: held.searchParams.get("draft") ?? "" });
    expect(again.searchParams.get("done")).toBe("1");
    expect(await responses(f.formId)).toHaveLength(1);
  }, 60_000);

  it("holds again when the name has changed", async () => {
    const f = await makeForm("changed", [NAME]);
    const [name] = f.keys;
    const first = await post("submit", f.publicId, { submitToken: "tok-changed", ["answer:" + name]: "ZZ UX TEST HARBOUR" });
    const token = first.searchParams.get("draft") ?? "";
    const second = await post("submit", f.publicId, { submitToken: "tok-changed", draft: token, ["answer:" + name]: "ZZ UX TEST LIGHTHOUSE" });
    expect(second.searchParams.get("msg")).toBe("name-checked");
    expect(await responses(f.formId)).toHaveLength(0);
    const third = await post("submit", f.publicId, { submitToken: "tok-changed", draft: token, ["answer:" + name]: "ZZ UX TEST LIGHTHOUSE" });
    expect(third.searchParams.get("done")).toBe("1");
  }, 60_000);

  it("passes a name with a valid proof from the check route, and an advisory question", async () => {
    const f = await makeForm("proof", [NAME]);
    const [name] = f.keys;
    const proof = makeNameCheckProof({ formId: f.formId, fieldKey: name, name: "ZZ UX TEST HARBOUR", nowMs: Date.now() });
    const done = await post("submit", f.publicId, { submitToken: "tok-proof", ["answer:" + name]: "ZZ UX TEST HARBOUR", ["name-check-proof:" + name]: proof });
    expect(done.searchParams.get("done")).toBe("1");

    const a = await makeForm("advisory", [NAME]);
    await db.formField.updateMany({ where: { formId: a.formId, key: a.keys[0] }, data: { validation: { nameCheckMode: "advisory" } } });
    const free = await post("submit", a.publicId, { submitToken: "tok-adv", ["answer:" + a.keys[0]]: "ZZ UX TEST HARBOUR" });
    expect(free.searchParams.get("done")).toBe("1");
  }, 60_000);

  it("never holds when the mark cannot be written: the response goes in", async () => {
    const f = await makeForm("nomark", [NAME]);
    marks.fail = true;
    const done = await post("submit", f.publicId, { submitToken: "tok-nomark", ["answer:" + f.keys[0]]: "ZZ UX TEST HARBOUR" });
    expect(done.searchParams.get("done")).toBe("1");
    expect(await responses(f.formId)).toHaveLength(1);
  }, 60_000);

  const pdfFile = (name: string) => new File([Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF")], name, { type: "application/pdf" });

  async function makeFileForm(tag: string, multiple: boolean) {
    const f = await makeForm(tag, [NAME, { type: "FILE_UPLOAD", label: "Proof of address", isRequired: true }]);
    const [name, file] = f.keys;
    if (multiple) await db.formField.updateMany({ where: { formId: f.formId, key: file }, data: { validation: { allowMultipleFiles: true } } });
    const names = multiple ? ["ZZ UX TEST a.pdf", "ZZ UX TEST b.pdf"] : ["ZZ UX TEST a.pdf"];
    const values = { submitToken: "tok-" + tag, ["answer:" + name]: "ZZ UX TEST HARBOUR", [fileInputName(file)]: names.map(pdfFile) };
    return { ...f, names, values };
  }

  it.each([["one", false], ["many", true]])("sends each attached file exactly once when the mark cannot be written (%s)", async (label, multiple) => {
    const f = await makeFileForm("nomark-file-" + label, multiple);
    marks.fail = true;
    const done = await post("submit", f.publicId, f.values);
    expect(done.searchParams.get("done")).toBe("1");
    const [response, ...more] = await responses(f.formId);
    expect(more).toHaveLength(0);
    const uploads = await db.formUpload.findMany({ where: { formId: f.formId } });
    expect(uploads.map((upload) => upload.submissionId)).toEqual(f.names.map(() => response?.id));
  }, 60_000);

  it("does not store a file twice when the second try is refused", async () => {
    const f = await makeFileForm("nomark-refused", true);
    marks.fail = true;
    submits.failSecond = true;
    const back = await post("submit", f.publicId, f.values);
    expect(back.searchParams.get("msg")).toBe("invalid");
    expect(await db.formUpload.count({ where: { formId: f.formId } })).toBe(f.names.length);
  }, 60_000);

  it("says what is wrong first, and does not hold an answer that would be refused", async () => {
    const f = await makeForm("wrong", [NAME, { type: "SHORT_TEXT", label: "Your note", isRequired: true }]);
    const bad = await post("submit", f.publicId, { submitToken: "tok-wrong", ["answer:" + f.keys[0]]: "ZZ UX TEST HARBOUR" });
    expect(bad.searchParams.get("msg")).toBe("invalid");
  }, 60_000);

  it("keeps an attached file through the hold, with saving switched off", async () => {
    const f = await makeForm("file", [NAME, { type: "FILE_UPLOAD", label: "Proof of address", isRequired: true }], { saveAndContinue: false });
    const [name, file] = f.keys;
    const pdf = new File([Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF")], "ZZ UX TEST.pdf", { type: "application/pdf" });
    const held = await post("submit", f.publicId, { submitToken: "tok-file", ["answer:" + name]: "ZZ UX TEST HARBOUR", [fileInputName(file)]: pdf });
    expect(held.searchParams.get("msg")).toBe("name-checked");
    const token = held.searchParams.get("draft") ?? "";
    const draft = await draftOf(token);
    expect(await db.formUpload.count({ where: { draftId: draft.id } })).toBe(1);
    const done = await post("submit", f.publicId, { submitToken: "tok-file", draft: token, ["answer:" + name]: "ZZ UX TEST HARBOUR" });
    expect(done.searchParams.get("done")).toBe("1");
    expect(await db.formUpload.count({ where: { formId: f.formId, submissionId: { not: null } } })).toBe(1);
  }, 60_000);

  it("still holds when an ID number is kept on the draft and left blank on the page", async () => {
    const f = await makeForm("id", [{ type: "SHORT_TEXT", label: "NRIC / FIN number", isRequired: true }, NAME]);
    const [id, name] = f.keys;
    const saved = await post("save-draft", f.publicId, { ["answer:" + id]: "S1234567D" });
    const token = saved.searchParams.get("draft") ?? "";
    const held = await post("submit", f.publicId, { submitToken: "tok-id", draft: token, ["answer:" + id]: "", ["answer:" + name]: "ZZ UX TEST HARBOUR" });
    expect(held.searchParams.get("msg")).toBe("name-checked");
    const done = await post("submit", f.publicId, { submitToken: "tok-id", draft: token, ["answer:" + id]: "", ["answer:" + name]: "ZZ UX TEST HARBOUR" });
    expect(done.searchParams.get("done")).toBe("1");
    const [response] = await responses(f.formId);
    expect(JSON.stringify(response?.answers)).toContain("567D");
  }, 60_000);
});

const PAGED: Q[] = [NAME, { type: "PAGE_BREAK", label: "Second" }, { type: "SHORT_TEXT", label: "Your note" }];

describe("Continue holds an unchecked company name once (real database)", () => {
  it("holds on the name's page, then goes on; Back never holds", async () => {
    const f = await makeForm("step", PAGED);
    const [name, , note] = f.keys;
    const page1 = { scope: "page", page: "", pageKeys: name, go: "next", ["answer:" + name]: "ZZ UX TEST HARBOUR" };
    const held = await post("step", f.publicId, page1);
    expect(held.searchParams.get("msg")).toBe("name-checked");
    expect(held.searchParams.get("page")).toBeNull();
    const token = held.searchParams.get("draft") ?? "";
    const next = await post("step", f.publicId, { ...page1, draft: token });
    expect(next.searchParams.get("msg")).toBeNull();
    expect(next.searchParams.get("page")).not.toBeNull();
    const back = await post("step", f.publicId, { scope: "page", page: next.searchParams.get("page") ?? "", pageKeys: note, go: "back", draft: token });
    expect(back.searchParams.get("msg")).toBeNull();
  }, 60_000);

  it("goes on without a search once this address has used up its name checks", async () => {
    const f = await makeForm("step-rate", PAGED);
    const ip = "203.0.113." + (1 + Math.floor(Math.random() * 250));
    for (let i = 0; i < 20; i++) await checkNameCheckRate(ip, f.publicId);
    const next = await post("step", f.publicId, { scope: "page", page: "", pageKeys: f.keys[0], go: "next", ["answer:" + f.keys[0]]: "ZZ UX TEST HARBOUR" }, ip);
    expect(next.searchParams.get("msg")).toBeNull();
    expect(next.searchParams.get("page")).not.toBeNull();
    const draft = await draftOf(next.searchParams.get("draft"));
    expect(JSON.stringify(draft.metadata)).toContain("RATE_LIMITED");
  }, 60_000);

  it("goes on when the mark cannot be written, with the page's answer kept", async () => {
    const f = await makeForm("step-nomark", PAGED);
    marks.fail = true;
    const next = await post("step", f.publicId, { scope: "page", page: "", pageKeys: f.keys[0], go: "next", ["answer:" + f.keys[0]]: "ZZ UX TEST HARBOUR" });
    expect(next.searchParams.get("msg")).toBeNull();
    expect(next.searchParams.get("page")).not.toBeNull();
    expect((await draftOf(next.searchParams.get("draft"))).answers).toMatchObject({ [f.keys[0]]: "ZZ UX TEST HARBOUR" });
  }, 60_000);

  it("remembers a name checked with the button through to the last page and the review step", async () => {
    for (const review of [false, true]) {
      const f = await makeForm("carry-" + review, PAGED, review ? { completion: { reviewStep: true } } : {});
      const [name, , note] = f.keys;
      const proof = makeNameCheckProof({ formId: f.formId, fieldKey: name, name: "ZZ UX TEST HARBOUR", nowMs: Date.now() });
      const first = await post("step", f.publicId, { scope: "page", page: "", pageKeys: name, go: "next", ["answer:" + name]: "ZZ UX TEST HARBOUR", ["name-check-proof:" + name]: proof });
      expect(first.searchParams.get("msg")).toBeNull();
      const token = first.searchParams.get("draft") ?? "";
      const page = first.searchParams.get("page") ?? "";
      const lastPage = { scope: "page", page, pageKeys: note, draft: token, ["answer:" + note]: "done" };
      if (review) await post("step", f.publicId, { ...lastPage, go: "next" });
      const done = await post("submit", f.publicId, { submitToken: "tok-carry-" + review, ...(review ? { scope: "review", draft: token } : lastPage) });
      expect(done.searchParams.get("msg")).toBeNull();
      expect(done.searchParams.get("done")).toBe("1");
    }
  }, 60_000);

  it("Submit from the review step goes back to the page of a name that was never seen", async () => {
    const f = await makeForm("review", PAGED, { completion: { reviewStep: true } });
    const [name] = f.keys;
    // Saved without checking: Save never checks.
    const saved = await post("save-draft", f.publicId, { scope: "page", page: "", pageKeys: name, ["answer:" + name]: "ZZ UX TEST HARBOUR" });
    const token = saved.searchParams.get("draft") ?? "";
    const held = await post("submit", f.publicId, { scope: "review", submitToken: "tok-review", draft: token });
    expect(held.searchParams.get("msg")).toBe("name-checked");
    expect(held.searchParams.get("review")).toBeNull();
    const state = await loadFormPageState({ workspaceId: f.workspaceId, formId: f.formId, draft: token, link: null, done: false, msg: "name-checked", page: held.searchParams.get("page") });
    if (state.kind !== "form") throw new Error("expected the form");
    expect(state.form.fields.map((field) => field.key)).toContain(name);
    const done = await post("submit", f.publicId, { scope: "review", submitToken: "tok-review", draft: token });
    expect(done.searchParams.get("done")).toBe("1");
  }, 60_000);
});
