import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { BACKUP_SYSTEM_GRANTS } from "@/server/backups/backup-system-grants";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { loadTestDb } from "./helpers/test-db";

// M12: a backup reads every model in one snapshot. A row committed by someone else while the backup runs must
// not show up in a model read after the snapshot started.
const hook = vi.hoisted(() => ({ run: null as null | (() => Promise<void>) }));
vi.mock("@/server/backups/read-model-rows", async (orig) => {
  const real = await orig<typeof import("@/server/backups/read-model-rows")>();
  return {
    ...real,
    readModelRows: (async (scoped: never, model: string) => {
      // Runs after the first model was read, so after the snapshot started.
      if (model === "Proposal" && hook.run) {
        const fn = hook.run;
        hook.run = null;
        await fn();
      }
      return real.readModelRows(scoped, model);
    }) as typeof real.readModelRows,
  };
});

let db: PrismaClient;
beforeAll(async () => {
  db = await loadTestDb();
});
afterAll(async () => {
  await db.$disconnect();
});

describe("collectBackupPayload", () => {
  it("is one snapshot", async () => {
    const { collectBackupPayload } = await import("@/server/backups/collect-backup-payload");
    const ws = await createTestWorkspace(db, "snap");
    const ctx = makeSystemCtx(ws.workspaceId, "Mei Ling Tan", BACKUP_SYSTEM_GRANTS);
    try {
      hook.run = async () => {
        await db.connector.create({
          data: { workspaceId: ws.workspaceId, type: "AI", name: "Late", provider: "openrouter", configEncrypted: "v1:x" },
        });
      };
      const payload = await collectBackupPayload(ctx);
      expect(payload.models.Connector).toBe(0);
    } finally {
      await db.connector.deleteMany({ where: { workspaceId: ws.workspaceId } });
      await db.workspace.delete({ where: { id: ws.workspaceId } }).catch(() => undefined);
    }
  }, 60_000);
});
