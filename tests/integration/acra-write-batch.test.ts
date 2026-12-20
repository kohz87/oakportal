import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ACRA_SYNC_GRANTS } from "@/server/acra/sync/acra-sync-config";
import { writeAcraBatch } from "@/server/acra/sync/write-acra-batch";
import type { AcraStoredRow } from "@/server/acra/sync/to-stored-acra-row";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeWorkspace } from "./helpers/make-workspace";

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const row = (uen: string, entityName: string): AcraStoredRow => ({ uen, entityName, entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-01" });

describe("writeAcraBatch (the real function)", () => {
  // The import adds the returned count to the dataset's kept rows, which the drop checks compare, so it must be what is stored.
  it("returns the rows stored after a repeated UEN is removed, keeps the last one, and stamps the rows with the run", async () => {
    const ws = await makeWorkspace("acra-write-batch");
    workspaces.push(ws.id);
    const ctx = makeSystemCtx(ws.id, "ACRA sync", ACRA_SYNC_GRANTS);
    await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", lockRunId: "run-one" } });

    const written = await writeAcraBatch(ctx, "run-one", [row("2030000001A", "ZZ UX TEST FIRST"), row("2030000002B", "ZZ UX TEST TWO"), row("2030000001A", "ZZ UX TEST LAST")]);

    expect(written).toBe(2);
    const stored = await db.acraEntity.findMany({ where: { workspaceId: ws.id }, orderBy: { uen: "asc" } });
    expect(stored.map((entity) => [entity.uen, entity.entityName, entity.syncRunId])).toEqual([
      ["2030000001A", "ZZ UX TEST LAST", "run-one"],
      ["2030000002B", "ZZ UX TEST TWO", "run-one"],
    ]);
  }, 60_000);

  it("writes nothing and returns 0 for an empty batch, and re-stamps a replaced row with the new run", async () => {
    const ws = await makeWorkspace("acra-write-batch-restamp");
    workspaces.push(ws.id);
    const ctx = makeSystemCtx(ws.id, "ACRA sync", ACRA_SYNC_GRANTS);
    await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", lockRunId: "run-one" } });
    expect(await writeAcraBatch(ctx, "run-one", [])).toBe(0);
    await writeAcraBatch(ctx, "run-one", [row("2030000001A", "ZZ UX TEST ONE")]);
    await db.acraSyncState.updateMany({ where: { workspaceId: ws.id, id: "main" }, data: { lockRunId: "run-two" } });

    await writeAcraBatch(ctx, "run-two", [row("2030000001A", "ZZ UX TEST ONE")]);

    const stored = await db.acraEntity.findMany({ where: { workspaceId: ws.id } });
    expect(stored).toHaveLength(1);
    expect(stored[0]!.syncRunId).toBe("run-two");
  }, 60_000);
});
