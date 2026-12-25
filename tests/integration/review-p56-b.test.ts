import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PermissionAction } from "@/generated/prisma/client";
import type { PrismaClient } from "@/generated/prisma/client";
import { dataEntryName } from "@/lib/backup/data-entry-name";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";
import { buildBackupInMemory } from "../helpers/old-backup/build-backup-in-memory";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { downloadWorkspaceBackup } from "@/server/backups/download-workspace-backup";
import { listWorkspaceBackups } from "@/server/backups/list-workspace-backups";
import { pruneWorkspaceBackups } from "@/server/backups/prune-workspace-backups";
import { deactivateMember } from "@/server/admin-identity/deactivate-member";
import { INVITE_TOKEN_TTL_MS } from "@/server/admin-identity/invite-ttl";
import { inviteUser } from "@/server/admin-identity/invite-user";
import { removeMember } from "@/server/admin-identity/remove-member";
import type { HomeItem } from "@/server/home/home-item";
import { listNeedAFix } from "@/server/home/list-need-a-fix";
import type { HomeSources } from "@/server/home/load-home-sources";
import { connectScore } from "@/server/mcp/connect-score";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { loadTestDb } from "./helpers/test-db";
import { personCtx } from "./helpers/person-ctx";

let db: PrismaClient;
let storageDir: string;
const created: string[] = [];
const ACTIONS = [PermissionAction.READ, PermissionAction.CREATE, PermissionAction.UPDATE, PermissionAction.DELETE, PermissionAction.APPROVE];
const ALL_GRANTS = PERMISSION_RESOURCES.flatMap((resource) => ACTIONS.map((action) => ({ resource, action })));
const BACKUP_GRANTS = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]] as const;

async function backupPerson(label: string): Promise<{ workspaceId: string; ctx: Ctx }> {
  const ws = await createTestWorkspace(db, label);
  created.push(ws.workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(ws.workspaceId, BACKUP_GRANTS as unknown as [string, "READ" | "CREATE" | "UPDATE" | "DELETE"][]);
  return { workspaceId: ws.workspaceId, ctx: personCtx(user.id, ws.workspaceId, role.id) };
}

async function adminWorkspace(label: string) {
  const ws = await createTestWorkspace(db, label);
  created.push(ws.workspaceId);
  const admin = await db.role.create({
    data: { workspaceId: ws.workspaceId, name: "Admin", description: "Test", isSystem: true, permissions: { create: ALL_GRANTS } },
    select: { id: true },
  });
  const member = async (name: string) => {
    const user = await makeUser({ name });
    await makeMembership(user.id, ws.workspaceId, admin.id);
    return user;
  };
  return { workspaceId: ws.workspaceId, adminRoleId: admin.id, member };
}

let releaseMutex: () => Promise<void>;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-p56b-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, 120_000);

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("backups", () => {
  it("prunes only scheduled backups and keeps manual ones", async () => {
    const { ctx } = await backupPerson("p56b-prune");
    const manual = await createWorkspaceBackup(ctx, { name: "Before the filing run" });
    for (let i = 0; i < 3; i++) await createWorkspaceBackup(ctx, { backupType: "SCHEDULED", name: "Nightly " + i });
    expect(await pruneWorkspaceBackups(ctx, 1)).toBe(2);
    const left = await listWorkspaceBackups(ctx);
    expect(left.map((b) => b.id)).toContain(manual.id);
    expect(left.filter((b) => b.backupType === "SCHEDULED")).toHaveLength(1);
  });

  it("writes BACKUP_DOWNLOADED to the audit log when a backup is downloaded", async () => {
    const { workspaceId, ctx } = await backupPerson("p56b-download");
    const row = await createWorkspaceBackup(ctx, {});
    (await downloadWorkspaceBackup(ctx, { backupId: row.id })).stream.destroy();
    const entries = await db.auditLog.findMany({ where: { workspaceId, action: "BACKUP_DOWNLOADED" } });
    expect(entries).toHaveLength(1);
    expect(entries[0]?.resourceId).toBe(row.id);
  });

  it("leaves outbox message bodies and stored link copies out of the backup rows", async () => {
    const { workspaceId, ctx } = await backupPerson("p56b-redact");
    await db.outboxEmail.create({
      data: {
        workspaceId,
        to: ["client@kopilane.example"],
        subject: "Sign your documents",
        textBody: "Open https://portal.example/s/SECRET-LINK-TOKEN to sign",
        htmlBody: "<a href='https://portal.example/s/SECRET-LINK-TOKEN'>Sign</a>",
      },
    });
    const payload = await buildBackupInMemory(ctx);
    const entry = payload.dataEntries.find((e) => e.name === dataEntryName("OutboxEmail"));
    const text = Buffer.from(entry!.bytes).toString("utf8");
    expect(text).toContain("Sign your documents");
    expect(text).not.toContain("SECRET-LINK-TOKEN");
  });
});

describe("identity", () => {
  it("lets only one of two Admins suspend the other when they act at the same moment", async () => {
    const ws = await adminWorkspace("p56b-race");
    const first = await ws.member("Priya Raman");
    const second = await ws.member("Kenneth Ang");
    const results = await Promise.allSettled([
      deactivateMember(personCtx(first.id, ws.workspaceId, ws.adminRoleId), { userId: second.id }),
      deactivateMember(personCtx(second.id, ws.workspaceId, ws.adminRoleId), { userId: first.id }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const refused = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(refused.reason).toBeInstanceOf(ConflictError);
    expect(await db.membership.count({ where: { workspaceId: ws.workspaceId, status: "ACTIVE" } })).toBe(1);
  });

  it("revokes a person's agent tokens when they are suspended or removed", async () => {
    const ws = await adminWorkspace("p56b-tokens");
    const boss = await ws.member("Priya Raman");
    const suspended = await ws.member("Kenneth Ang");
    const removed = await ws.member("Hana Kim");
    const ctx = personCtx(boss.id, ws.workspaceId, ws.adminRoleId);
    const mint = (userId: string, n: string) =>
      db.agentToken.create({
        data: { workspaceId: ws.workspaceId, name: n, tokenHash: "hash-" + n + userId, tokenPrefix: "oak_test", scopes: ["list_tasks"], createdById: userId },
      });
    const a = await mint(suspended.id, "a");
    const b = await mint(removed.id, "b");
    const keep = await mint(boss.id, "c");
    await deactivateMember(ctx, { userId: suspended.id });
    await removeMember(ctx, { userId: removed.id });
    expect((await db.agentToken.findUnique({ where: { id: a.id } }))?.revokedAt).not.toBeNull();
    expect((await db.agentToken.findUnique({ where: { id: b.id } }))?.revokedAt).not.toBeNull();
    expect((await db.agentToken.findUnique({ where: { id: keep.id } }))?.revokedAt).toBeNull();
  });

  it("gives an invitation link seven days", async () => {
    const ws = await adminWorkspace("p56b-invite");
    const admin = await ws.member("Mei Ling Tan");
    const staff = await db.role.create({ data: { workspaceId: ws.workspaceId, name: "Staff", description: "Test", isSystem: true }, select: { id: true } });
    const result = await inviteUser(personCtx(admin.id, ws.workspaceId, ws.adminRoleId), {
      name: "Harbourline Desk",
      email: "invitee-p56b-" + Date.now().toString(36) + "@example.test",
      roleId: staff.id,
    });
    const token = await db.passwordResetToken.findFirst({ where: { userId: result.userId } });
    const left = token!.expiresAt.getTime() - Date.now();
    expect(INVITE_TOKEN_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000);
    expect(left).toBeGreaterThan(INVITE_TOKEN_TTL_MS - 60_000);
    expect(left).toBeLessThanOrEqual(INVITE_TOKEN_TTL_MS);
    const mail = await db.outboxEmail.findFirst({ where: { workspaceId: ws.workspaceId } });
    expect(mail?.textBody).toContain("7 days");
  });
});

describe("Score connect", () => {
  it("makes exactly one token and one connection when two connects race", async () => {
    const ws = await createTestWorkspace(db, "p56b-score");
    created.push(ws.workspaceId);
    const user = await makeUser({ name: "Arjun Nair" });
    const role = await makeRole(ws.workspaceId, [["mcp", "READ"], ["mcp", "UPDATE"], ["mcp", "CREATE"]]);
    const ctx = personCtx(user.id, ws.workspaceId, role.id);
    const results = await Promise.allSettled([
      connectScore(ctx, { baseUrl: "https://score.example.com" }),
      connectScore(ctx, { baseUrl: "https://score.example.com" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.agentToken.count({ where: { workspaceId: ws.workspaceId, revokedAt: null } })).toBe(1);
    expect(await db.scoreConnection.count({ where: { workspaceId: ws.workspaceId, status: "CONNECTED" } })).toBe(1);
  });
});

describe("Need a fix", () => {
  const item = (id: string, source: HomeItem["source"]): HomeItem => ({
    id, source, title: id, context: "", href: "/", tone: "red", companyId: null, companyName: null, dayKey: null, pill: "Start here · x", scoreDrafted: false,
  });
  const section = (...items: HomeItem[]) => ({ count: items.length, items });

  it("lists late deadlines and tasks after the Start here item, without it and without pills", async () => {
    const ctx = makeSystemCtx("p56b-home-ws", "Home test", []);
    const top = item("deadline-1", "overdue-deadline");
    const sources: HomeSources = {
      deadlines: section(top, item("deadline-2", "overdue-deadline")),
      tasks: section(item("task-1", "overdue-task")),
      envelopes: section(),
      proposals: section(),
      coverage: section(),
      blockingCoverage: [],
      requests: section(),
    };
    const result = await listNeedAFix(ctx, sources, top);
    expect(result.count).toBe(2);
    expect(result.items.map((i) => i.id)).toEqual(["deadline-2", "task-1"]);
    expect(result.items.every((i) => i.pill === null)).toBe(true);
  });

  it("does not take one off the count when Start here is a different kind of item", async () => {
    const ctx = makeSystemCtx("p56b-home-ws", "Home test", []);
    const top = item("envelope-1", "attention-envelope");
    const sources: HomeSources = {
      deadlines: section(item("deadline-2", "overdue-deadline")),
      tasks: section(),
      envelopes: section(top),
      proposals: section(),
      coverage: section(),
      blockingCoverage: [],
      requests: section(),
    };
    expect((await listNeedAFix(ctx, sources, top)).count).toBe(1);
  });
});
