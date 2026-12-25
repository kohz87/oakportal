import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";

// Every workspace-loop job, over two workspaces of which the bad ones cannot even be opened.
const world = vi.hoisted(() => ({ ids: [] as string[] }));
vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: async () => world.ids }));
const work = vi.hoisted(() => (result: object) => async (ctx: { workspaceId: string }) => {
  if (ctx.workspaceId.startsWith("bad")) throw new Error("ZZ UX TEST broken workspace");
  return result;
});
vi.mock("@/server/recycle-bin/purge-deleted-before", () => ({ purgeDeletedBefore: work({ purged: 0, skipped: 0 }) }));
vi.mock("@/server/billing/reconcile/reconcile-billing", () => ({ reconcileBilling: work({ generation: { created: 0 } }) }));
vi.mock("@/server/tasks/stages/advance-task-stages", () => ({ advanceTaskStages: work({ waited: 0, answered: 0 }) }));
vi.mock("@/server/automations/run/run-workspace-automations", () => ({ runWorkspaceAutomations: work({ matched: 0, ran: 0, failed: 0, needsAttention: 0 }) }));
vi.mock("@/server/sharepoint/filing/run-sharepoint-filings", () => ({ runSharePointFilings: work({ filed: 1, failed: 0 }) }));
vi.mock("@/server/client-services/reconcile-workspace-deadlines", () => ({ reconcileWorkspaceDeadlines: work({ services: 1, created: 0, redated: 0, cancelled: 0, rulesAttached: 0, linked: 0, failures: [], warnings: [] }) }));
vi.mock("@/server/requests/due-reminder-requests", () => ({ listDueReminderRequests: work([{ id: "r1" }]) }));
vi.mock("@/server/requests/send-request-reminder", () => ({ sendRequestReminder: work({ sent: 1 }) }));
// Reached by the imports only: nothing here may use the real client, so any use of it fails the test.
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ esigningEnvelope: { findMany: async () => [] } }) }));
vi.mock("@/server/esigning/public/sweep-draft-files", () => ({ sweepDraftFiles: async () => undefined }));
vi.mock("@/lib/ctx/system-ctx", () => ({
  makeSystemCtx: (workspaceId: string, name: string) => {
    if (name === "E-signing expiry" && workspaceId.startsWith("bad")) throw new Error("ZZ UX TEST broken workspace");
    return { workspaceId };
  },
}));
vi.mock("@/server/mailbox-sync/sync-mailbox", () => ({ syncMailbox: work({ status: "done", linked: 0 }) }));

import { automationsRunJob } from "./jobs/automations-run";
import { billingReconcileJob } from "./jobs/billing-reconcile";
import { binPurgeJob } from "./jobs/bin-purge";
import { deadlinesReconcileJob } from "./jobs/deadlines-reconcile";
import { documentRequestRemindersJob } from "./jobs/document-request-reminders";
import { esigningExpiryJob } from "./jobs/esigning-expiry";
import { mailboxSyncJob } from "./jobs/mailbox-sync";
import { sharepointFilingJob } from "./jobs/sharepoint-filing";
import { taskStagesAdvanceJob } from "./jobs/task-stages-advance";
import { jobResult, PROBLEMS_PREFIX } from "./job-result";

const jobCtx = { runId: "run-1", log: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() } };

describe("jobResult", () => {
  it("fails only when something failed and nothing worked, and marks a mix", () => {
    fc.assert(
      fc.property(fc.string(), fc.nat(50), fc.nat(50), (detail, done, failed) => {
        if (failed > 0 && done === 0) return void expect(() => jobResult(detail, done, failed)).toThrow(detail);
        expect(jobResult(detail, done, failed)).toBe((failed > 0 ? PROBLEMS_PREFIX : "") + detail);
      }),
    );
  });
});

describe.each([
  ["automations-run", automationsRunJob],
  ["billing-reconcile", billingReconcileJob],
  ["bin-purge", binPurgeJob],
  ["deadlines-reconcile", deadlinesReconcileJob],
  ["document-request-reminders", documentRequestRemindersJob],
  ["esigning-expiry", esigningExpiryJob],
  ["mailbox-sync", mailboxSyncJob],
  ["sharepoint-filing", sharepointFilingJob],
  ["task-stages-advance", taskStagesAdvanceJob],
])("%s", (_name, job) => {
  it("fails when every workspace failed", async () => {
    world.ids = ["bad-1", "bad-2"];
    await expect(job(jobCtx)).rejects.toThrow(/failed|not filed/);
  });
  it("finishes with problems when one workspace failed and another did not", async () => {
    world.ids = ["bad-1", "good-1"];
    expect(await job(jobCtx)).toMatch(/^Finished with problems: /);
  });
  it("is an ordinary success when none failed", async () => {
    world.ids = ["good-1"];
    expect(await job(jobCtx)).not.toContain("problems");
  });
});
