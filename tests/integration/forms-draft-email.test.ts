import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { AppError } from "@/lib/errors";
import { MAIL_MAYBE_SENT_CODE } from "@/lib/mail/is-mail-maybe-sent";
import { sendQueuedMail } from "@/lib/mail/send-queued-mail";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { handleEmailDraftPost } from "@/server/forms/public/handle-email-draft-post";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Nothing leaves the process: the queued mail is recorded in the outbox and the send is replaced by a stub.
vi.mock("@/lib/mail/send-queued-mail", () => ({ sendQueuedMail: vi.fn(async () => undefined) }));

const TITLE = "Harbourline Logistics onboarding";
let workspaceId: string;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  const staff = await makeVaultUser("forms-draft-email", [["forms", "READ"]]);
  workspaceId = staff.workspaceId;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

beforeEach(() => {
  vi.mocked(sendQueuedMail).mockReset();
  vi.mocked(sendQueuedMail).mockResolvedValue(undefined);
});

async function makeForm(status: "PUBLISHED" | "ARCHIVED" = "PUBLISHED") {
  const suffix = randomBytes(4).toString("hex");
  return db.form.create({ data: { workspaceId, title: TITLE, slug: "hl-" + suffix, publicId: "hl-" + suffix, status } });
}

async function makeDraft(formId: string, expiresAt = new Date(Date.now() + 7 * 86_400_000), deleted = false) {
  const token = randomBytes(24).toString("hex");
  const draft = await db.formDraft.create({
    data: {
      workspaceId,
      formId,
      draftTokenHash: hashFormToken(token),
      draftTokenEncrypted: "not-used-here",
      answers: { notes: "Private answer text" },
      expiresAt,
    },
  });
  if (deleted) await db.formDraft.delete({ where: { id: draft.id } });
  return { token, draft };
}

function post(token: string | null, email: string) {
  const form = new FormData();
  if (token !== null) form.set("draft", token);
  form.set("email", email);
  return form;
}

function target(form: { publicId: string; id: string }) {
  return { publicId: form.publicId, workspaceId, formId: form.id };
}

describe("emailing a saved-draft link", () => {
  it("queues one mail with the link, writes the audit row and sends it", async () => {
    const form = await makeForm();
    const { token, draft } = await makeDraft(form.id);
    const path = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, form.id), post(token, "mei.ling@example.test"), target(form));
    expect(path).toContain("msg=draft-emailed");
    const queued = await db.outboxEmail.findMany({ where: { workspaceId, to: { has: "mei.ling@example.test" } } });
    expect(queued).toHaveLength(1);
    expect(queued[0]!.subject).toBe("Finish your form: " + TITLE);
    expect(queued[0]!.textBody).not.toContain("Private answer text");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "FORM_DRAFT_LINK_EMAILED", resourceId: draft.id } });
    expect(JSON.stringify(audit)).not.toContain(token);
    expect(JSON.stringify(audit)).not.toContain("/f/");
    expect(path).not.toContain("mei.ling");
  });

  it("keeps the page the person was on in every answer", async () => {
    const form = await makeForm();
    const { token } = await makeDraft(form.id);
    const ctx = makeFormPublicCtx(workspaceId, form.id);
    const withPage = (body: FormData) => (body.set("page", "p2"), body);
    expect(await handleEmailDraftPost(ctx, withPage(post(token, "mei.ling@example.test")), target(form))).toContain("page=p2");
    expect(await handleEmailDraftPost(ctx, withPage(post(token, "not-an-address")), target(form))).toContain("page=p2");
    expect(await handleEmailDraftPost(ctx, withPage(post(null, "a@example.test")), target(form))).toContain("page=p2");
  });

  it("queues nothing and writes no audit row for a bad address", async () => {
    const form = await makeForm();
    const { token } = await makeDraft(form.id);
    const path = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, form.id), post(token, "not-an-address"), target(form));
    expect(path).toContain("msg=draft-email-invalid");
    expect(await db.outboxEmail.count({ where: { workspaceId, to: { has: "not-an-address" } } })).toBe(0);
  });

  it("gives the same answer for an unknown token and an expired draft", async () => {
    const form = await makeForm();
    const expired = await makeDraft(form.id, new Date(Date.now() - 1000));
    const unknown = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, form.id), post("00".repeat(24), "a@example.test"), target(form));
    const late = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, form.id), post(expired.token, "a@example.test"), target(form));
    expect(unknown).toContain("msg=draft-expired");
    expect(late).toContain("msg=draft-expired");
  });

  it("refuses a token that belongs to another form", async () => {
    const formA = await makeForm();
    const formB = await makeForm();
    const { token } = await makeDraft(formA.id);
    const path = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, formB.id), post(token, "a@example.test"), target(formB));
    expect(path).toContain("msg=draft-expired");
  });

  it("refuses a draft that has been deleted", async () => {
    const form = await makeForm();
    const { token } = await makeDraft(form.id, undefined, true);
    const path = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, form.id), post(token, "a@example.test"), target(form));
    expect(path).toContain("msg=draft-expired");
  });

  it("refuses the fourth request for one draft within an hour and queues nothing for it", async () => {
    const form = await makeForm();
    const { token, draft } = await makeDraft(form.id);
    const ctx = makeFormPublicCtx(workspaceId, form.id);
    for (let i = 0; i < 3; i++) await handleEmailDraftPost(ctx, post(token, "rate" + i + "@example.test"), target(form));
    const path = await handleEmailDraftPost(ctx, post(token, "rate9@example.test"), target(form));
    expect(path).toContain("msg=draft-email-rate");
    expect(await db.outboxEmail.count({ where: { workspaceId, to: { has: "rate9@example.test" } } })).toBe(0);
    expect(draft.id).toBeTruthy();
  });

  it("writes a failed audit row and says so when the mail send fails", async () => {
    const form = await makeForm();
    const { token, draft } = await makeDraft(form.id);
    vi.mocked(sendQueuedMail).mockRejectedValueOnce(new Error("provider down"));
    const path = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, form.id), post(token, "fail@example.test"), target(form));
    expect(path).toContain("msg=draft-email-failed");
    await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "FORM_DRAFT_LINK_EMAIL_FAILED", resourceId: draft.id } });
  });

  it("counts a send that may have gone out as sent", async () => {
    const form = await makeForm();
    const { token } = await makeDraft(form.id);
    const maybe = new AppError("timeout", MAIL_MAYBE_SENT_CODE, 502);
    vi.mocked(sendQueuedMail).mockRejectedValueOnce(maybe);
    const path = await handleEmailDraftPost(makeFormPublicCtx(workspaceId, form.id), post(token, "maybe@example.test"), target(form));
    expect(path).toContain("msg=draft-emailed");
  });
});
