import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { countNewResponses } from "@/server/forms/count-new-responses";
import { countNewResponsesByForm } from "@/server/forms/count-new-responses-by-form";
import { readReviewState } from "@/server/forms/responses/read-review-state";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [["forms", "READ"]];
let workspaceId: string;
let otherWorkspaceId: string;
let ctx: Ctx;
let noFormsCtx: Ctx;

async function form(workspace: string, slug: string, deleted = false) {
  return db.form.create({ data: { workspaceId: workspace, title: slug, slug, publicId: slug + "-" + workspace.slice(-8), status: "PUBLISHED", ...(deleted ? { deletedAt: new Date() } : {}) } });
}
async function response(workspace: string, formId: string, extra: Record<string, unknown> = {}) {
  return db.formSubmission.create({ data: { workspaceId: workspace, formId, answers: {}, ...extra } as never });
}

beforeAll(async () => {
  const ws = await makeWorkspace("forms-new-responses");
  const other = await makeWorkspace("forms-new-responses-other");
  const role = await makeRole(ws.id, GRANTS);
  const bare = await makeRole(ws.id, [["companies", "READ"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const bareUser = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, ws.id, role.id);
  await makeMembership(bareUser.id, ws.id, bare.id);
  workspaceId = ws.id;
  otherWorkspaceId = other.id;
  ctx = personCtx(user.id, ws.id, role.id);
  noFormsCtx = personCtx(bareUser.id, ws.id, bare.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await deleteTestWorkspace(db, otherWorkspaceId);
});

describe("countNewResponses", () => {
  it("counts responses not reviewed and not sent to intake, flagged ones included, in this workspace only, and the per-form numbers add up", async () => {
    const a = await form(workspaceId, "form-a");
    const b = await form(workspaceId, "form-b");
    const gone = await form(workspaceId, "form-gone", true);
    const foreign = await form(otherWorkspaceId, "form-foreign");
    expect(await countNewResponses(ctx)).toBe(0);

    await response(workspaceId, a.id); // new
    await response(workspaceId, a.id); // new
    await response(workspaceId, a.id, { metadata: { reviewedAt: new Date().toISOString(), reviewedById: "u1" } }); // reviewed
    await response(workspaceId, a.id, { metadata: { reviewedAt: null, reviewedById: null } }); // review cleared: new again
    await response(workspaceId, a.id, { deletedAt: new Date() }); // removed
    const sent = await response(workspaceId, b.id); // sent to intake
    await db.proposal.create({ data: { workspaceId, source: "FORM", sourceName: "Form", resource: "companies", changes: {}, sourceKind: "FORM", sourceRef: sent.id } });
    await response(workspaceId, b.id, { hasUnresolvedAiWarning: true }); // flagged
    const flaggedSent = await response(workspaceId, b.id, { hasUnresolvedAiWarning: true }); // flagged and sent: still waiting
    await db.proposal.create({ data: { workspaceId, source: "FORM", sourceName: "Form", resource: "companies", changes: {}, sourceKind: "FORM", sourceRef: flaggedSent.id } });
    await response(workspaceId, b.id, { hasUnresolvedAiWarning: true, metadata: { reviewedAt: new Date().toISOString() } }); // flagged but reviewed
    await response(workspaceId, gone.id); // form removed
    await response(otherWorkspaceId, foreign.id); // another workspace

    expect(await countNewResponses(ctx)).toBe(5);
    const byForm = await countNewResponsesByForm(ctx);
    expect(byForm.get(a.id)).toBe(3);
    expect(byForm.get(b.id)).toBe(2);
    expect(byForm.has(gone.id)).toBe(false);
    expect(byForm.has(foreign.id)).toBe(false);
    expect([...byForm.values()].reduce((sum, n) => sum + n, 0)).toBe(5);
  });

  it("reads Oakcloud's review words: reviewed and archived do not wait, needs follow-up does, in step with the status reader", async () => {
    const f = await form(workspaceId, "form-imported-states");
    const shapes: { metadata: unknown; waits: boolean }[] = [
      { metadata: { responseReviewStatus: "reviewed" }, waits: false },
      { metadata: { responseReviewStatus: "archived" }, waits: false },
      { metadata: { responseReviewStatus: "needs_follow_up" }, waits: true },
      { metadata: { responseReviewStatus: "new", reviewedAt: "2026-01-02T00:00:00.000Z" }, waits: false },
      { metadata: { responseReviewStatus: "something-else" }, waits: true },
      { metadata: { responseReviewStatus: "reviewed", responseTags: ["a"] }, waits: false },
      { metadata: [], waits: true },
    ];
    for (const shape of shapes) await response(workspaceId, f.id, { metadata: shape.metadata });
    const byForm = await countNewResponsesByForm(ctx);
    expect(byForm.get(f.id)).toBe(shapes.filter((shape) => shape.waits).length);
    const waiting = shapes.filter((shape) => shape.waits && readReviewState(shape.metadata).status !== "reviewed" && readReviewState(shape.metadata).status !== "archived");
    expect(waiting.length).toBe(byForm.get(f.id));
  });

  it("needs permission to read forms", async () => {
    await expect(countNewResponses(noFormsCtx)).rejects.toThrow(PermissionError);
    await expect(countNewResponsesByForm(noFormsCtx)).rejects.toThrow(PermissionError);
  });
});
