import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { readAiReview } from "@/server/forms/read-ai-review";
import { resolveAiWarning } from "@/server/forms/resolve-ai-warning";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let reader: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  staff = await makeVaultUser("forms-ai-resolve", [["forms", "READ"], ["forms", "UPDATE"]]);
  reader = await makeVaultUser("forms-ai-reader", [["forms", "READ"]]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await deleteTestWorkspace(db, reader.workspaceId);
});

const AI_REVIEW = {
  aiReview: {
    status: "completed",
    reviewRequired: true,
    severity: "medium",
    summary: "The statement date is missing.",
    tags: ["date"],
    sections: [{ title: "Notes", type: "text", content: "Check the date." }],
    warningSignature: "sig-1",
    resolvedWarningSignature: null,
    processedAt: "2026-12-01T01:00:00.000Z",
  },
  responseTags: ["follow-up"],
  userAgent: "made-up-agent",
  locale: "en-SG",
};

async function makeFlagged() {
  const suffix = randomBytes(4).toString("hex");
  const form = await db.form.create({
    data: { workspaceId: staff.workspaceId, title: "Harbourline Logistics onboarding", slug: "ai-" + suffix, publicId: "ai-" + suffix, status: "PUBLISHED" },
  });
  const submission = await db.formSubmission.create({
    data: {
      workspaceId: staff.workspaceId,
      formId: form.id,
      answers: { notes: "x" },
      metadata: JSON.parse(JSON.stringify(AI_REVIEW)),
      hasUnresolvedAiWarning: true,
      aiReviewStatus: "completed",
    },
  });
  return { form, submission };
}

describe("resolving an AI warning", () => {
  it("clears the column, keeps the reason, and keeps every other metadata key", async () => {
    const { form, submission } = await makeFlagged();
    const before = JSON.parse(JSON.stringify(submission.metadata));
    await resolveAiWarning(staff.ctx, { formId: form.id, submissionId: submission.id, reason: "Statement checked by phone" });
    const after = await db.formSubmission.findUniqueOrThrow({ where: { id: submission.id } });
    expect(after.hasUnresolvedAiWarning).toBe(false);
    const review = readAiReview(after.metadata);
    expect(review?.resolvedWarningSignature).toBe("sig-1");
    expect(review?.resolvedReason).toBe("Statement checked by phone");
    const afterJson = JSON.parse(JSON.stringify(after.metadata)) as Record<string, unknown>;
    expect(afterJson.responseTags).toEqual(before.responseTags);
    expect(afterJson.userAgent).toBe(before.userAgent);
    expect(afterJson.locale).toBe(before.locale);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FORM_AI_WARNING_RESOLVED", resourceId: submission.id } });
    expect(JSON.stringify(audit)).toContain("Statement checked by phone");
  });

  it("refuses a second resolve as nothing to resolve", async () => {
    const { form, submission } = await makeFlagged();
    await resolveAiWarning(staff.ctx, { formId: form.id, submissionId: submission.id, reason: "First" });
    await expect(resolveAiWarning(staff.ctx, { formId: form.id, submissionId: submission.id, reason: "Second" })).rejects.toThrow(ValidationError);
  });

  it("refuses a read-only person", async () => {
    const { form, submission } = await makeFlagged();
    await expect(resolveAiWarning(reader.ctx, { formId: form.id, submissionId: submission.id, reason: "No rights" })).rejects.toThrow(PermissionError);
  });
});
