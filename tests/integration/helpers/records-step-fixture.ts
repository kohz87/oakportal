import { db } from "@/lib/db/client";
import { claimedRecordStep } from "./claimed-record-step";
import { deleteTestWorkspace } from "./delete-test-workspace";
import { makeBuilderFixture } from "./make-builder-fixture";

// The set-up the record step tests share: a workspace with a form, and a claimed "Update records" step for one response.
// clearWorkspaces removes what setup made (call it in afterAll).
export function recordsStepFixture() {
  const workspaces: string[] = [];
  return {
    async setup(label: string) {
      const fx = await makeBuilderFixture(label);
      workspaces.push(fx.workspaceId);
      return fx;
    },
    stepFor(fx: { workspaceId: string; staff: { userId: string }; formId: string }, subjectId: string, config: Record<string, unknown>) {
      return claimedRecordStep({
        workspaceId: fx.workspaceId,
        ownerId: fx.staff.userId,
        trigger: "FORM_SUBMITTED",
        formId: fx.formId,
        subjectId,
        actionType: "UPDATE_RECORDS_FROM_RESPONSE",
        config,
      });
    },
    async clearWorkspaces() {
      for (const id of workspaces) await deleteTestWorkspace(db, id);
    },
  };
}
