import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { createTestWorkspace } from "./helpers/create-test-workspace";

// M11: with a pool of one connection, a scoped write inside a scoped transaction must reuse the transaction's
// connection (restore-marker check and audit actor lookup included). Before the fix it waited for a second connection.
process.env.OAKPORTAL_DB_POOL_MAX = "1";

describe("scoped writes inside a transaction", () => {
  afterAll(async () => {
    const { db } = await import("@/lib/db/client");
    await db.$disconnect();
  });

  it("run on one connection and still refuse writes while a restore runs", async () => {
    const { db } = await import("@/lib/db/client");
    const { getScopedDb } = await import("@/lib/db/scoped");
    const { writeAudit } = await import("@/lib/audit/write-audit");
    const ws = await createTestWorkspace(db, "pool");
    const ctx = makeSystemCtx(ws.workspaceId, "Mei Ling Tan");
    const scoped = getScopedDb(ctx);
    try {
      await scoped.$transaction(
        async (tx) => {
          await tx.connector.create({
            data: { workspaceId: ws.workspaceId, type: "AI", name: "Harbourline", provider: "openrouter", configEncrypted: "v1:not-a-real-secret" },
          });
          await writeAudit(tx, ctx, { action: "test", resource: "connector", summary: "pool test" });
        },
        { timeout: 4000, maxWait: 2000 },
      );
      expect(await scoped.connector.count()).toBe(1);

      await db.workspace.update({ where: { id: ws.workspaceId }, data: { restoringSince: new Date() } });
      await expect(
        scoped.$transaction(
          async (tx) => {
            await tx.connector.create({
              data: { workspaceId: ws.workspaceId, type: "AI", name: "Kopi Lane", provider: "openrouter", configEncrypted: "v1:not-a-real-secret" },
            });
          },
          { timeout: 4000, maxWait: 2000 },
        ),
      ).rejects.toThrow(/restor/i);
    } finally {
      await db.workspace.delete({ where: { id: ws.workspaceId } }).catch(() => undefined);
    }
  }, 30_000);
});
