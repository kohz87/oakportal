import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "ws-zz" }) }));
const world = vi.hoisted(() => ({ backups: [] as object[], schedule: null as object | null, notices: vi.fn(async () => []), rows: vi.fn<(...args: unknown[]) => object[]>(() => []) }));
vi.mock("@/server/backups/list-workspace-backups", () => ({ listWorkspaceBackups: async () => world.backups }));
vi.mock("@/server/backups/get-backup-schedule", () => ({ getBackupSchedule: async () => world.schedule }));
vi.mock("@/server/backups/lock/get-backup-lock-status", () => ({ getBackupLockStatus: async () => ({}) }));
vi.mock("@/server/home/load-backup-notices", () => ({ loadBackupNotices: world.notices }));
vi.mock("@/server/home/load-system-notices", () => ({ loadSystemNotices: async () => [] }));
vi.mock("@/server/home/load-job-statuses", () => ({ loadJobStatuses: async () => [] }));
vi.mock("@/lib/env/oakcloud-import-enabled", () => ({ oakcloudImportEnabled: () => false }));
vi.mock("../../_shared/SystemNoticeStrip", () => ({ SystemNoticeStrip: () => null }));
vi.mock("./_components/NewBackupButton", () => ({ NewBackupButton: () => null }));
vi.mock("./_components/JobsCard", () => ({ JobsCard: () => null }));
vi.mock("./_components/lock/BackupLockCard", () => ({ BackupLockCard: () => null }));
vi.mock("./_components/BackupsTable", () => ({ BackupsTable: () => null }));
vi.mock("./_components/ScheduleForm", () => ({ ScheduleForm: () => null }));
vi.mock("./_lib/backup-rows", () => ({ backupRows: world.rows }));
vi.mock("./_lib/next-run-text", () => ({ nextRunText: () => "" }));
vi.mock("./_lib/schedule-form-values", () => ({ scheduleFormValues: () => ({}) }));

describe("backup page", () => {
  it("passes on which backup is kept beyond the number to keep, and asks for notices that suit the page", async () => {
    const made = (id: string, missing: number) => ({ id, status: "COMPLETED", backupType: "SCHEDULED", createdAt: new Date(0), manifestJson: { missingFiles: Array(missing).fill({}) } });
    world.backups = [made("new", 1), made("whole", 0)];
    world.schedule = { isEnabled: true, maxBackups: 1, nextRunAt: null };
    await Page();
    expect(world.rows).toHaveBeenLastCalledWith(world.backups, "whole");
    expect(world.notices).toHaveBeenLastCalledWith(expect.anything(), { onBackupPage: true });
    world.backups = [];
    world.schedule = null;
  });
});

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
