import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getSubmission } from "@/server/forms/get-submission";
import { listFormsNeedingAttention } from "@/server/forms/list-forms-needing-attention";
import { listRecentSubmissions } from "@/server/forms/list-recent-submissions";
import { listResponseHistory } from "@/server/forms/responses/list-response-history";
import { setResponseReviewStatus } from "@/server/forms/responses/set-response-review-status";
import { setResponseTags } from "@/server/forms/responses/set-response-tags";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";
import { makeVaultUser } from "./helpers/make-vault-user";

let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let reader: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  fx = await makeResponseFixture("forms-review");
  reader = await makeVaultUser("forms-review-reader", [["forms", "READ"]]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await deleteTestWorkspace(db, reader.workspaceId);
});

const auditRows = (submissionId: string, action: string) => db.auditLog.findMany({ where: { resource: "forms", resourceId: submissionId, action } });

describe("review states", () => {
  it("sets each state, keeps other metadata, and undoes with New", async () => {
    const response = await fx.addResponse({ metadata: { aiReview: { score: 3 }, responseTags: ["Imported tag"], nameCheckResults: [1] } });
    const ref = { formId: fx.formId, submissionId: response.id };
    for (const status of ["reviewed", "needs_follow_up", "archived"] as const) {
      const done = await setResponseReviewStatus(fx.staff.ctx, { ...ref, status });
      expect(done.status).toBe(status);
      const detail = await getSubmission(fx.staff.ctx, ref);
      expect(detail.reviewState.status).toBe(status);
      expect(detail.reviewState.byId).toBe(fx.staff.userId);
      expect(detail.reviewState.at).not.toBeNull();
    }
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(stored.metadata).toMatchObject({ responseReviewStatus: "archived", aiReview: { score: 3 }, responseTags: ["Imported tag"], nameCheckResults: [1] });
    const undone = await setResponseReviewStatus(fx.staff.ctx, { ...ref, status: "new" });
    expect(undone).toEqual({ status: "new", previous: "archived" });
    const cleared = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(cleared.metadata).not.toHaveProperty("responseReviewStatus");
    expect(cleared.metadata).not.toHaveProperty("reviewedAt");
    expect(cleared.metadata).toMatchObject({ aiReview: { score: 3 }, responseTags: ["Imported tag"] });
  });

  it("audits who and what before and after, and writes nothing when the state does not change", async () => {
    const response = await fx.addResponse();
    const ref = { formId: fx.formId, submissionId: response.id };
    await setResponseReviewStatus(fx.staff.ctx, { ...ref, status: "needs_follow_up" });
    await setResponseReviewStatus(fx.staff.ctx, { ...ref, status: "needs_follow_up" });
    const rows = await auditRows(response.id, "FORM_RESPONSE_REVIEW_SET");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.before).toEqual({ status: "new" });
    expect(rows[0]?.after).toEqual({ status: "needs_follow_up" });
    expect(rows[0]?.actorId).toBe(fx.staff.userId);
  });

  it("shows an imported Oakcloud state with no stamp", async () => {
    const response = await fx.addResponse({ metadata: { responseReviewStatus: "needs_follow_up", responseTags: ["Call back", "call back", "  VIP  "] } });
    const detail = await getSubmission(fx.staff.ctx, { formId: fx.formId, submissionId: response.id });
    expect(detail.reviewState).toEqual({ status: "needs_follow_up", at: null, byId: null });
    expect(detail.tags).toEqual(["Call back", "VIP"]);
    // Nothing was rewritten on read.
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(stored.metadata).toEqual({ responseReviewStatus: "needs_follow_up", responseTags: ["Call back", "call back", "  VIP  "] });
  });

  it("needs forms update, a signed-in person and a response of this form", async () => {
    const response = await fx.addResponse();
    await expect(setResponseReviewStatus(reader.ctx, { formId: fx.formId, submissionId: response.id, status: "reviewed" })).rejects.toThrow(PermissionError);
    await expect(setResponseReviewStatus(fx.staff.ctx, { formId: fx.formId, submissionId: "nope", status: "reviewed" })).rejects.toThrow(NotFoundError);
    await expect(setResponseReviewStatus({ ...fx.staff.ctx, userId: null }, { formId: fx.formId, submissionId: response.id, status: "reviewed" })).rejects.toThrow();
  });

  it("keeps a tag and a review change that happen together", async () => {
    const response = await fx.addResponse();
    const ref = { formId: fx.formId, submissionId: response.id };
    await Promise.all([setResponseReviewStatus(fx.staff.ctx, { ...ref, status: "reviewed" }), setResponseTags(fx.staff.ctx, { ...ref, tags: ["Priority"] })]);
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(stored.metadata).toMatchObject({ responseReviewStatus: "reviewed", responseTags: ["Priority"] });
  });
});

describe("tags", () => {
  it("normalises, audits before and after, and clears with an empty list", async () => {
    const response = await fx.addResponse({ metadata: { responseTags: ["Old"], aiReview: { a: 1 } } });
    const ref = { formId: fx.formId, submissionId: response.id };
    const saved = await setResponseTags(fx.staff.ctx, { ...ref, tags: ["  New   tag ", "new tag", "Second"] });
    expect(saved.tags).toEqual(["New tag", "Second"]);
    const rows = await auditRows(response.id, "FORM_RESPONSE_TAGS_SET");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.before).toEqual({ tags: ["Old"] });
    expect(rows[0]?.after).toEqual({ tags: ["New tag", "Second"] });
    await setResponseTags(fx.staff.ctx, { ...ref, tags: [] });
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(stored.metadata).toEqual({ aiReview: { a: 1 } });
  });

  it("needs forms update", async () => {
    const response = await fx.addResponse();
    await expect(setResponseTags(reader.ctx, { formId: fx.formId, submissionId: response.id, tags: ["x"] })).rejects.toThrow(PermissionError);
  });
});

describe("history", () => {
  it("lists this response's entries only, newest first, with who and what", async () => {
    const response = await fx.addResponse();
    const other = await fx.addResponse();
    const ref = { formId: fx.formId, submissionId: response.id };
    await setResponseTags(fx.staff.ctx, { ...ref, tags: ["Priority"] });
    await setResponseReviewStatus(fx.staff.ctx, { ...ref, status: "reviewed" });
    await setResponseReviewStatus(fx.staff.ctx, { formId: fx.formId, submissionId: other.id, status: "archived" });
    const history = (await listResponseHistory(fx.staff.ctx, ref)).entries;
    expect(history.map((row) => row.summary)).toEqual(["Set a form response to Reviewed", "Set the tags on a form response"]);
    expect(history[0]?.who).toBe("Mei Ling Tan");
    expect(history[0]!.at.getTime()).toBeGreaterThanOrEqual(history[1]!.at.getTime());
    await expect(listResponseHistory(fx.staff.ctx, { formId: fx.formId, submissionId: "nope" })).rejects.toThrow(NotFoundError);
  });

  // Regression: a history longer than 50 entries stopped there without a word.
  it("lists the newest 50 entries and says when older ones were left out", async () => {
    const response = await fx.addResponse();
    const entry = (n: number) => ({ workspaceId: fx.workspaceId, actorType: "PERSON", actorName: "Mei Ling Tan", channel: "PORTAL", action: "UPDATED", resource: "forms", resourceId: response.id, summary: "Entry " + n, at: new Date(Date.UTC(2026, 11, 1, 0, n)) });
    await db.auditLog.createMany({ data: Array.from({ length: 50 }, (_, n) => entry(n)) as never });
    const ref = { formId: fx.formId, submissionId: response.id };
    expect(await listResponseHistory(fx.staff.ctx, ref)).toMatchObject({ cut: false });
    await db.auditLog.create({ data: entry(50) as never });
    const history = await listResponseHistory(fx.staff.ctx, ref);
    expect(history.cut).toBe(true);
    expect(history.entries).toHaveLength(50);
    expect(history.entries[0]?.summary).toBe("Entry 50");
  });

  it("shows the respondent's own submit as a respondent", async () => {
    const response = await fx.addResponse();
    await db.auditLog.create({
      data: { workspaceId: fx.workspaceId, actorType: "PERSON", actorName: "Form respondent", channel: "CLIENT_LINK", action: "FORM_SUBMITTED", resource: "forms", resourceId: response.id, summary: "Submitted a form response" } as never,
    });
    const history = await listResponseHistory(fx.staff.ctx, { formId: fx.formId, submissionId: response.id });
    expect(history.cut).toBe(false);
    expect(history.entries[0]).toMatchObject({ who: "A respondent", summary: "Submitted a form response" });
  });
});

describe("recent responses and forms needing attention", () => {
  it("lists the 8 latest live responses with a status word", async () => {
    const f = await makeResponseFixture("forms-recent");
    try {
      for (let n = 0; n < 10; n++) await f.addResponse({ respondentName: n === 9 ? null : "Person " + n, respondentEmail: n === 9 ? "last@example.test" : null, submittedAt: new Date(Date.UTC(2026, 5, 1, 0, n)) });
      await f.addResponse({ deletedAt: new Date(), submittedAt: new Date(Date.UTC(2026, 5, 2)) });
      const recent = await listRecentSubmissions(f.staff.ctx, 8);
      expect(recent).toHaveLength(8);
      expect(recent[0]).toMatchObject({ respondentLabel: "last@example.test", status: "New" });
      expect(recent.every((row) => row.status === "New")).toBe(true);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("lists forms with unresolved warnings on live responses, or published with no questions, and no others", async () => {
    const f = await makeResponseFixture("forms-attention");
    try {
      await f.addResponse({ hasUnresolvedAiWarning: true });
      await f.addResponse({ hasUnresolvedAiWarning: true });
      await f.addResponse({ hasUnresolvedAiWarning: true, deletedAt: new Date() });
      await db.form.create({ data: { workspaceId: f.workspaceId, title: "ZZ Empty published", slug: "zz-empty-" + f.slug, publicId: "zz-empty-" + f.slug, status: "PUBLISHED" } });
      const draft = await db.form.create({ data: { workspaceId: f.workspaceId, title: "ZZ Empty draft", slug: "zz-draft-" + f.slug, publicId: "zz-draft-" + f.slug, status: "DRAFT" } });
      const rows = await listFormsNeedingAttention(f.staff.ctx);
      expect(rows.map((row) => row.title)).toEqual(["ZZ Empty published", "ZZ Harbourline onboarding"]);
      expect(rows.find((row) => row.id === f.formId)).toMatchObject({ flaggedResponses: 2, noQuestions: false });
      expect(rows.find((row) => row.title === "ZZ Empty published")).toMatchObject({ flaggedResponses: 0, noQuestions: true });
      expect(rows.some((row) => row.id === draft.id)).toBe(false);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });
});
