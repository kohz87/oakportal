import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";

// restoreBackupAction: a person with backup:update who types RESTORE restores the workspace (its safety backup is
// taken first). A caller without backup:update, a wrong typed word, or no session changes nothing.
holdFixtureLock();

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { restoreBackupAction } from "@/app/(staff)/setup/backup/actions/restore-backup-action";

const TIMEOUT = 120_000;
const FULL = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]] as const;
const ORIGINAL = "Kopi Lane Holdings Pte. Ltd.";
const workspaces: string[] = [];
let releaseMutex: () => Promise<void>;
let storageDir: string;
let full: Ctx;
let readOnly: Ctx;
let workspaceId: string;
let companyId: string;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-action-restore-"));
  process.env.STORAGE_PATH = storageDir;
  const ws = await makeWorkspace("action-restore");
  workspaceId = ws.id;
  workspaces.push(ws.id);
  const fullRole = await makeRole(ws.id, FULL as unknown as [string, "READ"][]);
  const readRole = await makeRole(ws.id, [["backup", "READ"], ["backup", "CREATE"]]);
  const fullUser = await makeUser({ name: "Mei Ling Tan" });
  const readUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(fullUser.id, ws.id, fullRole.id);
  await makeMembership(readUser.id, ws.id, readRole.id);
  full = personCtx(fullUser.id, ws.id, fullRole.id);
  readOnly = personCtx(readUser.id, ws.id, readRole.id);
  const company = await db.company.create({ data: { workspaceId, uen: "201812345K", name: ORIGINAL } });
  companyId = company.id;
}, 120_000);

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("restoreBackupAction", () => {
  it("refuses without backup:update, refuses a wrong typed word, and keeps the changed data", async () => {
    const backup = await createWorkspaceBackup(full, { name: "Kopi Lane before refusal" });
    await db.company.update({ where: { id: companyId }, data: { name: "Kopi Lane Changed Pte Ltd" } });

    mocks.requireCtx.mockResolvedValue(readOnly);
    const refused = await restoreBackupAction(backup.id, "", "RESTORE");
    expect(refused.ok).toBe(false);
    expect(refused.error).toBeTruthy();

    mocks.requireCtx.mockResolvedValue(full);
    const wrongWord = await restoreBackupAction(backup.id, "", "restore");
    expect(wrongWord.ok).toBe(false);

    expect((await db.company.findFirstOrThrow({ where: { id: companyId } })).name).toBe("Kopi Lane Changed Pte Ltd");
  }, TIMEOUT);

  it("refuses a caller with no session", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const result = await restoreBackupAction("missing-backup", "", "RESTORE");
    expect(result).toMatchObject({ ok: false, error: "Sign in to continue." });
  });

  it("restores the backup with the typed word for a person with backup:update", async () => {
    const backup = await createWorkspaceBackup(full, { name: "Kopi Lane before restore" });
    const savedName = (await db.company.findFirstOrThrow({ where: { id: companyId } })).name;
    await db.company.update({ where: { id: companyId }, data: { name: "Kopi Lane Edited Pte Ltd" } });

    mocks.requireCtx.mockResolvedValue(full);
    const result = await restoreBackupAction(backup.id, "", "RESTORE");
    expect(result.ok).toBe(true);
    expect(result.report).toBeDefined();
    expect((await db.company.findFirstOrThrow({ where: { id: companyId } })).name).toBe(savedName);
    expect(await db.company.count({ where: { workspaceId, name: "Kopi Lane Edited Pte Ltd" } })).toBe(0);
  }, TIMEOUT);
});
