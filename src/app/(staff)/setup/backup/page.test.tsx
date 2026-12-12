import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "ws-zz" }) }));
vi.mock("@/server/backups/list-workspace-backups", () => ({ listWorkspaceBackups: async () => [] }));
vi.mock("@/server/backups/get-backup-schedule", () => ({ getBackupSchedule: async () => null }));
vi.mock("@/server/backups/lock/get-backup-lock-status", () => ({ getBackupLockStatus: async () => ({}) }));
vi.mock("@/server/home/load-system-notices", () => ({ loadSystemNotices: async () => [] }));
vi.mock("@/server/home/load-job-statuses", () => ({ loadJobStatuses: async () => [] }));
vi.mock("@/lib/env/oakcloud-import-enabled", () => ({ oakcloudImportEnabled: () => false }));
vi.mock("../../_shared/SystemNoticeStrip", () => ({ SystemNoticeStrip: () => null }));
vi.mock("./_components/NewBackupButton", () => ({ NewBackupButton: () => null }));
vi.mock("./_components/JobsCard", () => ({ JobsCard: () => null }));
vi.mock("./_components/lock/BackupLockCard", () => ({ BackupLockCard: () => null }));
vi.mock("./_components/BackupsTable", () => ({ BackupsTable: () => null }));
vi.mock("./_components/ScheduleForm", () => ({ ScheduleForm: () => null }));
vi.mock("./_lib/backup-rows", () => ({ backupRows: () => [] }));
vi.mock("./_lib/next-run-text", () => ({ nextRunText: () => "" }));
vi.mock("./_lib/schedule-form-values", () => ({ scheduleFormValues: () => ({}) }));

describe("backup page SharePoint copy", () => {
  it("says copying backups to SharePoint comes after launch", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Copying backups to SharePoint comes after launch");
    expect(html).not.toContain("once the connector is set up");
  });

  it("shows Restore from SharePoint as coming after launch, not as needing a connector", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Restore from SharePoint");
    expect(html).toContain("Comes after launch");
    expect(html).not.toContain("Needs the");
  });
});
