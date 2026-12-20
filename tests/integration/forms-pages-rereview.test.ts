import "./load-test-env";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { checkFormPostRate } from "@/server/forms/public/check-form-post-rate";
import { fileInputName } from "@/server/forms/public/file-input-name";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { loadFormPageState } from "@/app/(public)/f/[publicId]/_lib/load-form-page-state";
import { GET as restartGet } from "@/app/(public)/f/[publicId]/restart/route";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { THREE, ips, workspaces, type Row } from "./helpers/paged-form-shared";
import { makeForm } from "./helpers/paged-form-make";
import { page } from "./helpers/paged-form-page";
import { post } from "./helpers/paged-form-post";
import { postResponse } from "./helpers/paged-form-post-response";
import { state } from "./helpers/paged-form-state";
import { draftOf } from "./helpers/paged-form-draft-of";

// The paged-form re-review fixes: a carried draft belongs to the link it was started from, "Start again", a double tap on
// Submit, a failed or rate-limited step, a draft saved whole, and a form whose second page starts out hidden. Made-up data.
let storageDir: string;
let staffWorkspace: string;
let staffUser: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-forms-pages-rereview-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
  const staff = await makeVaultUser("pf-rereview", [["forms", "READ"]]);
  staffWorkspace = staff.workspaceId;
  staffUser = staff.ctx.userId as string;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await deleteTestWorkspace(db, staffWorkspace);
  for (const ip of ips) await db.authAttempt.deleteMany({ where: { OR: [{ key: { startsWith: "form:step:ip:" + ip } }, { key: { startsWith: "form:ip:" + ip } }] } });
  await rm(storageDir, { recursive: true, force: true });
});

const submitToken = () => "t-" + randomBytes(6).toString("hex");

// A made-up contact with a personal link on the form, made straight in the table (no staff service needed here).
async function makeLink(made: { workspaceId: string; formId: string }): Promise<string> {
  const token = randomBytes(24).toString("hex");
  const contact = await db.contact.create({ data: { workspaceId: made.workspaceId, fullName: "ZZ UX TEST Contact " + token.slice(0, 4) } });
  await db.contactFormLink.create({ data: { workspaceId: made.workspaceId, contactId: contact.id, formId: made.formId, tokenHash: hashFormToken(token), tokenEncrypted: "not-used", linkedById: staffUser } });
  return token;
}

function open(made: { workspaceId: string; formId: string }, draft: string | null, link: string | null, fromCookie: boolean) {
  return loadFormPageState({ workspaceId: made.workspaceId, formId: made.formId, draft, draftFromCookie: fromCookie, link, done: false, msg: null });
}

describe("a draft this browser carries belongs to the link it was started from", () => {
  it("opens for the same link, and never for another contact's link or the plain link", async () => {
    const made = await makeForm("pf-cookie-link", THREE);
    const linkA = await makeLink(made);
    const linkB = await makeLink(made);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "ZZ UX TEST Ann"); d.set("link", linkA); });
    const token = one.searchParams.get("draft");
    const same = await open(made, token, linkA, true);
    expect(same.kind === "form" && same.form.answers.name).toBe("ZZ UX TEST Ann");
    expect(same.kind === "form" && same.form.restartHref).toBe("/f/" + made.publicId + "/restart?link=" + linkA);
    for (const link of [linkB, null]) {
      const other = await open(made, token, link, true);
      expect(other.kind).toBe("form");
      if (other.kind !== "form") continue;
      expect(other.form.answers.name).toBeUndefined();
      expect(other.form.draftToken).toBeNull();
      expect(other.form.restartHref).toBeNull();
    }
    // A draft started from the plain link does not open on a personal link either.
    const plain = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "ZZ UX TEST Ben"); });
    const mixed = await open(made, plain.searchParams.get("draft"), linkA, true);
    expect(mixed.kind === "form" && mixed.form.answers.name).toBeUndefined();
  });
});

describe("Start again", () => {
  it("removes the cookie and opens the first page, keeping a personal link", async () => {
    const made = await makeForm("pf-restart", THREE);
    const res = await restartGet(new Request("http://forms.test/f/" + made.publicId + "/restart?link=abc"), { params: Promise.resolve({ publicId: made.publicId }) });
    expect(res.status).toBe(303);
    expect(res.headers.get("set-cookie") ?? "").toContain("oak_fd_" + made.publicId + "=;");
    expect(res.headers.get("set-cookie") ?? "").toContain("Max-Age=0");
    const where = new URL(res.headers.get("location") ?? "", "http://forms.test");
    expect(where.pathname).toBe("/f/" + made.publicId);
    expect(where.searchParams.get("link")).toBe("abc");
    expect(where.searchParams.get("draft")).toBeNull();
  });

  it("answers 404 for a form that does not exist, and sets no cookie", async () => {
    const res = await restartGet(new Request("http://forms.test/f/nope/restart"), { params: Promise.resolve({ publicId: "nope" }) });
    expect(res.status).toBe(404);
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});

describe("the welcome-back notice", () => {
  it("shows for a saved draft opened from its link, and not when Edit or Back opens page 1 (step=1)", async () => {
    const made = await makeForm("pf-welcome", THREE);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "ZZ UX TEST Ann"); });
    const token = one.searchParams.get("draft");
    await db.formDraft.update({ where: { draftTokenHash: hashFormToken(token ?? "") }, data: { metadata: Prisma.DbNull } });
    const input = { workspaceId: made.workspaceId, formId: made.formId, draft: token, link: null, done: false, msg: null };
    const opened = await loadFormPageState(input);
    expect(opened.kind === "form" && opened.form.notice).toBe("resumed");
    const stepped = await loadFormPageState({ ...input, stepped: true });
    expect(stepped.kind === "form" && stepped.form.notice).toBeNull();
  });
});

describe("a second tap on Submit", () => {
  it("answers with the thank-you even when the saved answers are gone and a rule would now add a page", async () => {
    const rows: Row[] = [
      { key: "start" }, { key: "p2", type: "PAGE_BREAK" }, { key: "ask" }, { key: "p3", type: "PAGE_BREAK" },
      { key: "extra", required: true, condition: { fieldKey: "start", operator: "is_empty" } },
    ];
    const made = await makeForm("pf-double", rows);
    const one = await post("step", made.publicId, (d) => { page(d, "", ["start"], null); d.set("answer:start", "x"); });
    const token = one.searchParams.get("draft");
    const submitAs = submitToken();
    const go = () => post("submit", made.publicId, (d) => { page(d, "p2", ["ask"], token); d.set("answer:ask", "a"); d.set("submitToken", submitAs); });
    expect((await go()).searchParams.get("done")).toBe("1");
    const again = await go();
    expect(again.searchParams.get("done")).toBe("1");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(1);
  });
});

describe("a failed or rate-limited step", () => {
  it("a Continue whose answers cannot be kept comes back to the page it was sent from", async () => {
    const made = await makeForm("pf-failed-page", [{ key: "name" }, { key: "p2", type: "PAGE_BREAK" }, { key: "doc", type: "FILE_UPLOAD" }]);
    const pdf = new File([Buffer.from(await makePdfBytes(["Kopi Lane Holdings profile"]))], "profile.pdf", { type: "application/pdf" });
    // The file cannot be stored (the storage folder is a plain file), so nothing can be kept: the step fails.
    const real = process.env.STORAGE_PATH;
    process.env.STORAGE_PATH = join(storageDir, "not-a-folder");
    await writeFile(process.env.STORAGE_PATH, "x");
    try {
      const url = await post("step", made.publicId, (d) => { page(d, "p2", ["doc"], null); d.set(fileInputName("doc"), pdf); });
      expect(url.searchParams.get("msg")).toBe("failed");
      expect(url.searchParams.get("page")).toBe("p2");
    } finally {
      process.env.STORAGE_PATH = real;
    }
  });

  it("a rate-limited step that carries a file keeps the personal link", async () => {
    const made = await makeForm("pf-rate-link", [{ key: "doc", type: "FILE_UPLOAD" }, { key: "p2", type: "PAGE_BREAK" }, { key: "b" }]);
    const link = await makeLink(made);
    const ip = "100.127.250." + (1 + Math.floor(Math.random() * 200));
    ips.push(ip);
    const file = new File([Buffer.from("%PDF-1.4 test")], "a.pdf", { type: "application/pdf" });
    for (let i = 0; i < 60; i += 1) await checkFormPostRate(ip, made.publicId);
    const last = await postResponse("step", made.publicId, (d) => { page(d, "", ["doc"], null); d.set("link", link); d.set("file:doc", file); }, ip);
    expect(last.headers.get("location") ?? "").toContain("msg=rate");
    expect(last.headers.get("location") ?? "").toContain("link=" + link);
  }, 120_000);
});

describe("a draft saved as a whole form", () => {
  it("does not start a list of shown questions, so a cleared preselected choice is not offered again", async () => {
    const rows: Row[] = [{ key: "name" }, { key: "p2", type: "PAGE_BREAK" }, { key: "size", type: "SINGLE_CHOICE", options: ["small", "large"] }];
    const made = await makeForm("pf-whole", rows);
    await db.formField.updateMany({ where: { formId: made.formId, key: "size" }, data: { options: { choices: [{ value: "small", label: "small", defaultSelected: true }, { value: "large", label: "large" }], mapTo: null, presetId: null } } });
    const saved = await post("step", made.publicId, (d) => { page(d, "", ["name"], null); d.set("answer:name", "x"); });
    const token = saved.searchParams.get("draft");
    // Simulate a draft saved as a whole form: no list of shown questions, and a cleared choice.
    await db.formDraft.update({ where: { draftTokenHash: hashFormToken(token ?? "") }, data: { metadata: { carryOnly: true }, answers: { name: "x" } } });
    await post("step", made.publicId, (d) => { page(d, "", ["name"], token); d.set("answer:name", "y"); });
    expect((await draftOf(token)).metadata).toEqual({ carryOnly: true });
    expect((await state(made, new URL("http://forms.test/f/x?draft=" + token + "&page=p2"))).answers.size).toBeUndefined();
  });
});

describe("a form whose second page starts out hidden", () => {
  it("is still paged, so a page that appears later is reached by Submit as it is in the preview", async () => {
    const rows: Row[] = [
      { key: "start" }, { key: "p2", type: "PAGE_BREAK" }, { key: "extra", condition: { fieldKey: "start", operator: "equals", value: "yes" } },
    ];
    const made = await makeForm("pf-hidden-second", rows);
    const form = await open(made, null, null, false);
    expect(form.kind === "form" && form.form.paging).toMatchObject({ mode: "page", pageKey: null, total: 1 });
    expect(form.kind === "form" && form.form.fields.map((f) => f.key)).toEqual(["start"]);
  });

  it("Submit from that page with no draft stores the response when nothing new appears, and opens the new page with the answer kept when it does", async () => {
    const rows: Row[] = [
      { key: "start" }, { key: "p2", type: "PAGE_BREAK" }, { key: "extra", required: true, condition: { fieldKey: "start", operator: "equals", value: "yes" } },
    ];
    const made = await makeForm("pf-hidden-second-submit", rows);
    const done = await post("submit", made.publicId, (d) => { page(d, "", ["start"], null); d.set("answer:start", "no"); d.set("submitToken", submitToken()); });
    expect(done.searchParams.get("done")).toBe("1");
    expect(done.searchParams.get("msg")).toBeNull();
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(1);
    const res = await postResponse("submit", made.publicId, (d) => { page(d, "", ["start"], null); d.set("answer:start", "yes"); d.set("submitToken", submitToken()); });
    const next = new URL(res.headers.get("location") ?? "", "http://forms.test");
    expect(next.searchParams.get("page")).toBe("p2");
    expect(next.searchParams.get("msg")).toBeNull();
    expect(res.headers.get("set-cookie") ?? "").toContain("oak_fd_" + made.publicId + "=" + next.searchParams.get("draft"));
    expect((await state(made, next)).answers.start).toBe("yes");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(1);
  });

  it("a page post that names a draft which is gone is still refused as expired", async () => {
    const made = await makeForm("pf-named-gone", [{ key: "start" }, { key: "p2", type: "PAGE_BREAK" }, { key: "b" }]);
    const url = await post("submit", made.publicId, (d) => { page(d, "p2", ["b"], "A".repeat(43)); d.set("answer:b", "x"); d.set("submitToken", submitToken()); });
    expect(url.searchParams.get("msg")).toBe("draft-expired");
    expect(await db.formSubmission.count({ where: { formId: made.formId } })).toBe(0);
  });
});
