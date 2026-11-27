import { describe, expect, it } from "vitest";
import type { MigrationContext } from "../../scripts/migration/migrate/context/types";
import type { Delegate } from "../../scripts/migration/migrate/engine/delegate-for";
import type { TableSpec } from "../../scripts/migration/migrate/engine/types";
import { writeTargetRow } from "../../scripts/migration/migrate/engine/write-target-row";

const ctx = { workspaceId: "w1" } as MigrationContext;
const delegateWith = (existing: Record<string, unknown> | null, updates: unknown[]): Delegate =>
  ({
    findFirst: async () => existing,
    update: async (args: unknown) => void updates.push(args),
    create: async () => ({ id: "new1" }),
  }) as unknown as Delegate;

describe("writeTargetRow outcomes", () => {
  it("reports an existing row of a keep table as kept, and does not write it", async () => {
    const updates: unknown[] = [];
    const spec = { target: "User", keyFields: ["email"], onExisting: "keep" } as unknown as TableSpec;
    const out = await writeTargetRow(ctx, spec, delegateWith({ id: "u1" }, updates), { email: "mei.ling@kopilane.example" }, false);
    expect(out).toEqual({ kind: "written", id: "u1", created: false, kept: true });
    expect(updates).toEqual([]);
  });

  it("reports an overwritten row as updated (not kept) and a new row as created", async () => {
    const updates: unknown[] = [];
    const spec = { target: "Company", keyFields: ["id"] } as unknown as TableSpec;
    expect(await writeTargetRow(ctx, spec, delegateWith({ id: "c1" }, updates), { id: "c1", name: "Kopi Lane Holdings" }, false)).toEqual({ kind: "written", id: "c1", created: false });
    expect(updates).toHaveLength(1);
    expect(await writeTargetRow(ctx, spec, delegateWith(null, updates), { id: "c2" }, false)).toEqual({ kind: "written", id: "new1", created: true });
  });
});
