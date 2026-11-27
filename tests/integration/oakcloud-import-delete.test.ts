import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { deleteOakcloudImport } from "@/server/migration-import/remove/delete-oakcloud-import";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

let ws: TestWorkspace;
let ctx: Ctx;
const importIds: string[] = [];
let savedFlag: string | undefined;

async function makeEntry(status: "PREVIEWING" | "IMPORTING" | "FAILED"): Promise<string> {
  const row = await db.oakcloudImport.create({
    data: { status, fileName: "kopi-lane-backup.oakbackup", sizeBytes: BigInt(10), sha256: "0".repeat(64), storedPath: null },
  });
  importIds.push(row.id);
  return row.id;
}

beforeAll(async () => {
  savedFlag = process.env.OAKCLOUD_IMPORT_ENABLED;
  process.env.OAKCLOUD_IMPORT_ENABLED = "true";
  ws = await createTestWorkspace(db, "oakcloud-delete");
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(ws.workspaceId, [["backup", "UPDATE"]]);
  ctx = personCtx(user.id, ws.workspaceId, role.id);
});

afterAll(async () => {
  if (savedFlag === undefined) delete process.env.OAKCLOUD_IMPORT_ENABLED;
  else process.env.OAKCLOUD_IMPORT_ENABLED = savedFlag;
  await db.oakcloudImport.deleteMany({ where: { id: { in: importIds } } });
  await deleteTestWorkspace(db, ws.workspaceId);
});

describe("deleteOakcloudImport", () => {
  it("deletes an entry left in PREVIEWING or IMPORTING by a crash, because the install lock is free", async () => {
    for (const status of ["PREVIEWING", "IMPORTING"] as const) {
      const id = await makeEntry(status);
      await deleteOakcloudImport(ctx, id);
      expect(await db.oakcloudImport.findUnique({ where: { id } })).toBeNull();
    }
  }, 30_000);

  it("refuses while a run holds the install lock, and leaves the row as it was", async () => {
    const id = await makeEntry("IMPORTING");
    const lock = await acquireInstallImportLock();
    expect(lock).not.toBeNull();
    try {
      await expect(deleteOakcloudImport(ctx, id)).rejects.toBeInstanceOf(ConflictError);
    } finally {
      await lock?.release();
    }
    expect((await db.oakcloudImport.findUniqueOrThrow({ where: { id } })).status).toBe("IMPORTING");
  }, 30_000);
});
