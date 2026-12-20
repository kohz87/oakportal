import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { checkFormPostRate } from "@/server/forms/public/check-form-post-rate";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { THREE, ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { draftOf } from "./helpers/paged-form-draft-of";
import { ipFor } from "./helpers/paged-form-ip-for";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";
import { postResponse } from "./helpers/paged-form-post-response";
import { state } from "./helpers/paged-form-state";

// The paged-form review fixes: a page that appears after the main button was chosen, the draft cookie, preselected choices on later
// pages, files and rules, a deliberate save, a second submit, and the limit on steps that carry a file. Made-up data; no mail.
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-pages-fixes-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: { startsWith: "form:step:ip:" + ip } }, { key: { startsWith: "form:ip:" + ip } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

const submitToken = () => "t-" + randomBytes(6).toString("hex");
const YES_NO = ["yes", "no"];

describe("a page that appears or disappears after the main button was chosen", () => {
  const rows: Row[] = [
    { key: "start" }, { key: "p2", type: "PAGE_BREAK" }, { key: "ask", type: "SINGLE_CHOICE", options: YES_NO }, { key: "p3", type: "PAGE_BREAK" },
    { key: "extra", required: true, condition: { fieldKey: "ask", operator: "equals", value: "yes" } },
  ];

  it("Submit on a page that now has a later page goes on to it and stores nothing", async () => {
    const made = await makeForm("pf-appear", rows);
    const first = await post("step", made.publicId, (d) => { page(d, "", ["start"], null); d.set("answer:start", "a"); });
    // Page 2 offered Submit when it opened (no page 3 yet); the answer given on it brings page 3 in.
    const url = await post("submit", made.publicId, (d) => { page(d, "p2", ["ask"], first.searchParams.get("draft")); d.set("answer:ask", "yes"); d.set("submitToken", submitToken()); });
    expect(url.searchParams.get("page")).toBe("p3");
    expect(url.searchParams.get("msg")).toBeNull();
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
  });

  it("Continue when every later page is now hidden reopens the page with no error, and Submit then works", async () => {
    const made = await makeForm("pf-vanish", rows);
    const first = await post("step", made.publicId, (d) => { page(d, "", ["start"], null); d.set("answer:start", "a"); });
    const url = await post("step", made.publicId, (d) => { page(d, "p2", ["ask"], first.searchParams.get("draft")); d.set("answer:ask", "no"); });
    expect(url.searchParams.get("msg")).toBeNull();
    expect(url.searchParams.get("page")).toBe("p2");
    expect((await state(made, url)).paging).toMatchObject({ pageKey: "p2", primary: "submit" });
    const done = await post("submit", made.publicId, (d) => { page(d, "p2", ["ask"], url.searchParams.get("draft")); d.set("answer:ask", "no"); d.set("submitToken", submitToken()); });
    expect(done.searchParams.get("done")).toBe("1");
  });
});

describe("a stop block the person can clear", () => {
  it("keeps Continue on a page whose stop depends on an answer on that page, and drops it when nothing there can clear it", async () => {
    const stop = { infoStopsProgress: true };
    const rows: Row[] = [
      { key: "ask", type: "SINGLE_CHOICE", options: YES_NO }, { key: "p2", type: "PAGE_BREAK" },
      { key: "ok", type: "SINGLE_CHOICE", options: YES_NO }, { key: "warn", type: "PARAGRAPH", validation: stop, condition: { fieldKey: "ok", operator: "equals", value: "no" } },
      { key: "p3", type: "PAGE_BREAK" }, { key: "c" },
    ];
    const made = await makeForm("pf-clearable", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["ask"], null); d.set("answer:ask", "yes"); });
    const token = one.searchParams.get("draft");
    await post("step", made.publicId, (d) => { page(d, "p2", ["ok"], token, "back"); d.set("answer:ok", "no"); });
    const reopened = await state(made, new URL("http://forms.test/f/x?draft=" + token + "&page=p2"));
    expect(reopened.paging).toMatchObject({ pageKey: "p2", stopped: false });
    const fixed = await post("step", made.publicId, (d) => { page(d, "p2", ["ok"], token); d.set("answer:ok", "yes"); });
    expect(fixed.searchParams.get("page")).toBe("p3");
    const offPage: Row[] = [
      { key: "ask", type: "SINGLE_CHOICE", options: YES_NO }, { key: "p2", type: "PAGE_BREAK" },
      { key: "warn", type: "PARAGRAPH", validation: stop, condition: { fieldKey: "ask", operator: "equals", value: "no" } },
    ];
    const other = await makeForm("pf-unclearable", offPage);
    const start = await post("step", other.publicId, (d) => { page(d, "", ["ask"], null); d.set("answer:ask", "no"); });
    expect((await state(other, start)).paging).toMatchObject({ pageKey: "p2", stopped: true });
  });
});

describe("the draft cookie", () => {
  it("Continue sends a cookie for this form's pages that holds the draft, and finishing removes it", async () => {
    const made = await makeForm("pf-cookie", THREE);
    const res = await postResponse("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams.get("draft");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("oak_fd_" + made.publicId + "=" + token);
    expect(cookie).toContain("Path=/f/" + made.publicId);
    expect(cookie).toContain("HttpOnly");
    const finish = await postResponse("submit", made.publicId, (d) => { d.set("answer:name", "x"); d.set("answer:amount", "1"); d.set("submitToken", submitToken()); });
    expect(finish.headers.get("set-cookie") ?? "").toContain("Max-Age=0");
  });
});

describe("preselected choices after page 1", () => {
  it("are offered on a page not shown yet, and stay cleared once the person has cleared them", async () => {
    const rows: Row[] = [{ key: "name" }, { key: "p2", type: "PAGE_BREAK" }, { key: "size", type: "SINGLE_CHOICE", options: ["small", "large"], validation: undefined }];
    const made = await makeForm("pf-defaults", rows);
    await db.formField.updateMany({ where: { formId: made.formId, key: "size" }, data: { options: { choices: [{ value: "small", label: "small", defaultSelected: true }, { value: "large", label: "large" }], mapTo: null, presetId: null } } });
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    expect((await state(made, one)).answers.size).toBe("small");
    const token = one.searchParams.get("draft");
    const cleared = await post("step", made.publicId, (d) => { page(d, "p2", ["size"], token, "back"); });
    expect((await state(made, new URL("http://forms.test/f/x?draft=" + token + "&page=p2"))).answers.size).toBeUndefined();
    void cleared;
  });
});

describe("rules that depend on a file", () => {
  it("a question shown only when a file is there is on its page, and Continue on the page before it works", async () => {
    const rows: Row[] = [
      { key: "doc", type: "FILE_UPLOAD" }, { key: "p2", type: "PAGE_BREAK" },
      { key: "why", required: true, condition: { fieldKey: "doc", operator: "not_empty" } },
    ];
    const made = await makeForm("pf-file-rule", rows);
    const pdf = new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings profile"]))], "profile.pdf", { type: "application/pdf" });
    const one = await post("step", made.publicId, (d) => { page(d, "", ["doc"], null); d.set(fileInputName("doc"), pdf); });
    expect(one.searchParams.get("page")).toBe("p2");
    const form = await state(made, one);
    expect(form.fields.map((f) => f.key)).toEqual(["why"]);
  });
});

describe("a failed final submit and a rule that depends on a file", () => {
  it("opens the page of the question the file made necessary", async () => {
    const rows: Row[] = [
      { key: "doc", type: "FILE_UPLOAD" }, { key: "p2", type: "PAGE_BREAK" }, { key: "why", required: true, condition: { fieldKey: "doc", operator: "not_empty" } },
      { key: "p3", type: "PAGE_BREAK" }, { key: "amount" },
    ];
    const made = await makeForm("pf-fail-file", rows);
    const pdf = new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings profile"]))], "profile.pdf", { type: "application/pdf" });
    const one = await post("step", made.publicId, (d) => { page(d, "", ["doc"], null); d.set(fileInputName("doc"), pdf); });
    const url = await post("submit", made.publicId, (d) => { page(d, "p3", ["amount"], one.searchParams.get("draft")); d.set("answer:amount", "5"); d.set("submitToken", submitToken()); });
    expect(url.searchParams.get("msg")).toBe("invalid");
    expect(url.searchParams.get("page")).toBe("p2");
  });
});

describe("a deliberate save", () => {
  it("makes a carry draft a saved draft even when an answer on the page is wrong", async () => {
    const made = await makeForm("pf-save-bad", THREE);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = one.searchParams.get("draft");
    expect((await draftOf(token)).metadata).toMatchObject({ carryOnly: true });
    const data = new FormData();
    data.set("scope", "page"); data.set("page", "p2"); data.set("pageKeys", "email"); data.set("draft", token ?? ""); data.set("answer:email", "not-an-email");
    const { POST: savePost } = await import("@/app/(public)/f/[publicId]/save-draft/route");
    const encoded = new Response(data);
    const body = await encoded.arrayBuffer();
    const res = await savePost(new Request("http://forms.test/f/" + made.publicId + "/save-draft", { method: "POST", headers: { "content-type": encoded.headers.get("content-type") ?? "", "content-length": String(body.byteLength), "x-forwarded-for": ipFor() }, body }), { params: Promise.resolve({ publicId: made.publicId }) });
    expect(new URL(res.headers.get("location") ?? "", "http://forms.test").searchParams.get("msg")).toBe("saved-invalid");
    const row = await db.formDraft.findUniqueOrThrow({ where: { draftTokenHash: hashFormToken(token ?? "") } });
    expect(row.metadata).not.toHaveProperty("carryOnly");
    expect((row.expiresAt.getTime() - Date.now()) / 86_400_000).toBeGreaterThan(29);
  });
});

describe("a second submit from the review", () => {
  it("stores one response; a second with another token, after the draft is gone, stores nothing", async () => {
    const made = await makeForm("pf-two-tabs", THREE, { completion: { reviewStep: true } });
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = one.searchParams.get("draft") ?? "";
    await post("step", made.publicId, (d) => { page(d, "p2", ["email"], token); });
    await post("step", made.publicId, (d) => { page(d, "p3", ["amount"], token); d.set("answer:amount", "5"); });
    const first = await post("submit", made.publicId, (d) => { d.set("scope", "review"); d.set("draft", token); d.set("submitToken", submitToken()); });
    expect(first.searchParams.get("done")).toBe("1");
    const second = await post("submit", made.publicId, (d) => { d.set("scope", "review"); d.set("draft", token); d.set("submitToken", submitToken()); });
    expect(second.searchParams.get("msg")).toBe("draft-expired");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(1);
  });

  it("a double tap with the same token still answers as done", async () => {
    const made = await makeForm("pf-double", THREE, { completion: { reviewStep: true } });
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = one.searchParams.get("draft") ?? "";
    await post("step", made.publicId, (d) => { page(d, "p3", ["amount"], token); d.set("answer:amount", "5"); });
    const same = submitToken();
    await post("submit", made.publicId, (d) => { d.set("scope", "review"); d.set("draft", token); d.set("submitToken", same); });
    const again = await post("submit", made.publicId, (d) => { d.set("scope", "review"); d.set("draft", token); d.set("submitToken", same); });
    expect(again.searchParams.get("done")).toBe("1");
  });
});

describe("a page whose questions were removed while it was open", () => {
  it("a save from it never blanks the other pages", async () => {
    const made = await makeForm("pf-stale", THREE);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "Ann Tan"); });
    const token = one.searchParams.get("draft");
    await post("step", made.publicId, (d) => { page(d, "p2", ["gone_question"], token, "back"); });
    expect((await draftOf(token)).answers).toMatchObject({ name: "Ann Tan" });
  });
});

describe("steps that carry a file", () => {
  it("count against the save and submit limit, and a step without a file does not", async () => {
    const rows: Row[] = [{ key: "doc", type: "FILE_UPLOAD" }, { key: "p2", type: "PAGE_BREAK" }, { key: "b" }];
    const made = await makeForm("pf-file-rate", rows);
    const ip = ipFor();
    for (let i = 0; i < 60; i += 1) await checkFormPostRate(ip, made.publicId);
    const pdf = new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings profile"]))], "profile.pdf", { type: "application/pdf" });
    const refused = await post("step", made.publicId, (d) => { page(d, "", ["doc"], null); d.set(fileInputName("doc"), pdf); }, ip);
    expect(refused.searchParams.get("msg")).toBe("rate");
    const plain = await post("step", made.publicId, (d) => { page(d, "", ["doc"], null); }, ip);
    expect(plain.searchParams.get("msg")).not.toBe("rate");
  });
});
