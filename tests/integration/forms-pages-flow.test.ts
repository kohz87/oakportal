import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { THREE, ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { draftOf } from "./helpers/paged-form-draft-of";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";
import { state } from "./helpers/paged-form-state";

// Paged public forms end to end: Continue, Back, hidden pages, stop blocks, files, the review step and the final submit. Made-up
// data only; no mail and no network (nothing here sends or fetches).
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-pages-flow-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: "form:step:ip:" + ip }, { key: { startsWith: "form:step:ip:" + ip + ":" } }, { key: "form:ip:" + ip }, { key: { startsWith: "form:ip:" + ip + ":" } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

describe("paged public forms", () => {
  it("a Continue makes a carry draft that staff do not see, kept for a week, and it opens page 2 with page 2's questions only", async () => {
    const made = await makeForm("pf-carry", THREE, { saveAndContinue: false });
    const url = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    expect(url.searchParams.get("page")).toBe("p2");
    const draft = await draftOf(url.searchParams.get("draft"));
    expect(draft.metadata).toEqual({ carryOnly: true, seenKeys: ["name"] });
    const days = (draft.expiresAt.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThan(7.1);
    const form = await state(made, url);
    expect(form.fields.map((f) => f.key)).toEqual(["email"]);
    expect(form.paging).toMatchObject({ position: 2, total: 3 });
    expect(await db.formDraft.count({ where: { formId: made.formId } })).toBe(1);
  });

  it("Continue on page 2 keeps page 1's answer, and a file attached on page 1 survives Continue and Back", async () => {
    const rows: Row[] = [{ key: "name", required: true }, { key: "doc", type: "FILE_UPLOAD" }, { key: "p2", type: "PAGE_BREAK" }, { key: "email", label: "Email address" }];
    const made = await makeForm("pf-file", rows);
    const pdf = new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings profile"]))], "profile.pdf", { type: "application/pdf" });
    const first = await post("step", made.publicId, (d) => { page(d, "", ["name", "doc"], null); d.set("answer:name", "Ann Tan"); d.set(fileInputName("doc"), pdf); });
    expect(first.searchParams.get("page")).toBe("p2");
    const token = first.searchParams.get("draft");
    expect(await db.formUpload.count({ where: { formId: made.formId, draftId: { not: null } } })).toBe(1);
    const back = await post("step", made.publicId, (d) => { page(d, "p2", ["email"], token, "back"); d.set("answer:email", "ann@example.test"); });
    expect(back.searchParams.get("page")).toBeNull();
    const form = await state(made, back);
    expect(form.storedFiles.map((f) => f.fieldKey)).toEqual(["doc"]);
    expect((await draftOf(token)).answers).toMatchObject({ name: "Ann Tan", email: "ann@example.test" });
    const done = await post("submit", made.publicId, (d) => { page(d, "p2", ["email"], token); d.set("answer:email", "ann@example.test"); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(done.searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(submission.answers).toMatchObject({ name: "Ann Tan", email: "ann@example.test" });
    expect(await db.formUpload.count({ where: { formId: made.formId, submissionId: submission.id } })).toBe(1);
    expect(await db.formDraft.count({ where: { formId: made.formId } })).toBe(0);
  });

  it("wrong typed text kept on a later page does not block Continue on an earlier page", async () => {
    const made = await makeForm("pf-typed", THREE);
    const first = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = first.searchParams.get("draft");
    await post("step", made.publicId, (d) => { page(d, "p2", ["email"], token, "back"); d.set("answer:email", "not-an-email"); });
    expect((await draftOf(token)).answers).toMatchObject({ email: "not-an-email" });
    const again = await post("step", made.publicId, (d) => { page(d, "", ["name"], token); d.set("answer:name", "Ann Tan"); });
    expect(again.searchParams.get("msg")).toBeNull();
    expect(again.searchParams.get("page")).toBe("p2");
  });

  it("Continue and Back skip a page whose questions an earlier answer hid", async () => {
    const rows: Row[] = [
      { key: "ask", type: "SINGLE_CHOICE", options: ["yes", "no"] }, { key: "p2", type: "PAGE_BREAK" },
      { key: "b", condition: { fieldKey: "ask", operator: "equals", value: "yes" } }, { key: "p3", type: "PAGE_BREAK" }, { key: "c" },
    ];
    const made = await makeForm("pf-skip", rows);
    const next = await post("step", made.publicId, (d) => { page(d, "", ["ask"], null); d.set("answer:ask", "no"); });
    expect(next.searchParams.get("page")).toBe("p3");
    const back = await post("step", made.publicId, (d) => { page(d, "p3", ["c"], next.searchParams.get("draft"), "back"); });
    expect(back.searchParams.get("page")).toBeNull();
  });

  it("a page break whose own rule is false does not split: its questions stay on the page before", async () => {
    const rows: Row[] = [
      { key: "ask", type: "SINGLE_CHOICE", options: ["yes", "no"] }, { key: "p2", type: "PAGE_BREAK", condition: { fieldKey: "ask", operator: "equals", value: "yes" } }, { key: "b" },
    ];
    const made = await makeForm("pf-break", rows);
    const url = await post("step", made.publicId, (d) => { page(d, "", ["ask", "b"], null, "back"); d.set("answer:ask", "no"); });
    const form = await state(made, url);
    expect(form.fields.map((f) => f.key)).toEqual(["ask", "p2", "b"]);
    expect(form.paging).toBeNull();
  });

  it("a showing stop block refuses Continue and holds the person on its page; a hidden one does not", async () => {
    const stop = { infoStopsProgress: true };
    const rows: Row[] = [
      { key: "ask", type: "SINGLE_CHOICE", options: ["yes", "no"] }, { key: "p2", type: "PAGE_BREAK" },
      { key: "warn", type: "PARAGRAPH", label: "You cannot continue", validation: stop, condition: { fieldKey: "ask", operator: "equals", value: "no" } }, { key: "p3", type: "PAGE_BREAK" }, { key: "c" },
    ];
    const made = await makeForm("pf-stop", rows);
    const blocked = await post("step", made.publicId, (d) => { page(d, "", ["ask"], null); d.set("answer:ask", "no"); });
    expect(blocked.searchParams.get("page")).toBe("p2");
    const token = blocked.searchParams.get("draft");
    const refused = await post("step", made.publicId, (d) => { page(d, "p2", [], token); });
    expect(refused.searchParams.get("msg")).toBe("stopped");
    expect(refused.searchParams.get("page")).toBe("p2");
    const forged = await state(made, new URL("http://forms.test/f/x?draft=" + token + "&page=p3"));
    expect(forged.paging).toMatchObject({ pageKey: "p2", stopped: true });
    const allowed = await post("step", made.publicId, (d) => { page(d, "", ["ask"], null); d.set("answer:ask", "yes"); });
    expect(allowed.searchParams.get("page")).toBe("p3");
  });

  it("a submit with a showing stop block is refused and stores nothing", async () => {
    const made = await makeForm("pf-stop-submit", [{ key: "name" }, { key: "warn", type: "PARAGRAPH", label: "Closed", validation: { infoStopsProgress: true } }]);
    const url = await post("submit", made.publicId, (d) => { d.set("answer:name", "Ann Tan"); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(url.searchParams.get("msg")).toBe("stopped");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
  });

  it("the last page's Continue opens the review step, and submitting from the review stores every page and removes the draft", async () => {
    const made = await makeForm("pf-review", THREE, { completion: { reviewStep: true } });
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = one.searchParams.get("draft");
    await post("step", made.publicId, (d) => { page(d, "p2", ["email"], token); d.set("answer:email", "ann@example.test"); });
    const last = await post("step", made.publicId, (d) => { page(d, "p3", ["amount"], token); d.set("answer:amount", "120"); });
    expect(last.searchParams.get("review")).toBe("1");
    const form = await state(made, last);
    expect(form.paging).toMatchObject({ mode: "review", primary: "submit" });
    expect(form.reviewSections?.flatMap((s) => s.entries.map((e) => e.value))).toEqual(["Ann Tan", "ann@example.test", "120"]);
    const done = await post("submit", made.publicId, (d) => { d.set("scope", "review"); d.set("draft", token ?? ""); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(done.searchParams.get("done")).toBe("1");
    const submission = await db.formSubmission.findFirstOrThrow({ where: { formId: made.formId } });
    expect(submission.answers).toMatchObject({ name: "Ann Tan", email: "ann@example.test", amount: "120" });
    expect(await db.formDraft.count({ where: { formId: made.formId } })).toBe(0);
  });

  it("a final submit that fails on an earlier page opens that page, with its answers kept", async () => {
    const rows: Row[] = [{ key: "name" }, { key: "p2", type: "PAGE_BREAK" }, { key: "email", label: "Email address", required: true }, { key: "p3", type: "PAGE_BREAK" }, { key: "amount" }];
    const made = await makeForm("pf-fail", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const url = await post("submit", made.publicId, (d) => { page(d, "p3", ["amount"], one.searchParams.get("draft")); d.set("answer:amount", "5"); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(url.searchParams.get("msg")).toBe("invalid");
    expect(url.searchParams.get("page")).toBe("p2");
    expect((await state(made, url)).fieldErrors).toHaveProperty("email");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
    expect((await draftOf(url.searchParams.get("draft"))).answers).toMatchObject({ name: "Ann Tan", amount: "5" });
  });

  it("a draft of another form opens page 1 with the expired notice", async () => {
    const made = await makeForm("pf-own", THREE);
    const other = await makeForm("pf-other", THREE);
    const url = await post("step", other.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const form = await state(made, new URL("http://forms.test/f/x?draft=" + url.searchParams.get("draft") + "&page=p3"));
    expect(form.notice).toBe("draft-expired");
    expect(form.fields.map((f) => f.key)).toEqual(["name"]);
  });

  it("a one page form without a review step posts and answers as before, with no page in the address", async () => {
    const made = await makeForm("pf-single", [{ key: "name", required: true }]);
    const ok = await post("submit", made.publicId, (d) => { d.set("answer:name", "Ann Tan"); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    // The confirmation address carries the receipt token (r) of the response just made, and no page.
    expect([...ok.searchParams.keys()].sort()).toEqual(["done", "r"]);
    expect(ok.searchParams.get("done")).toBe("1");
    const bad = await post("submit", made.publicId, (d) => { d.set("answer:name", ""); d.set("submitToken", "t-" + randomBytes(6).toString("hex")); });
    expect(bad.searchParams.get("msg")).toBe("invalid");
    expect(bad.searchParams.has("page")).toBe(false);
  });
});
