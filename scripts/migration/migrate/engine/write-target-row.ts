import type { MigrationContext } from "../context/types";
import { type Delegate } from "./delegate-for";
import type { TableSpec } from "./types";

export type WriteOutcome =
  | { kind: "written"; id: string }
  | { kind: "other-workspace" };

// Creates the row, or updates the row the key fields already find in this workspace. Keys default to the id.
export async function writeTargetRow(
  ctx: MigrationContext,
  spec: TableSpec,
  delegate: Delegate,
  data: Record<string, unknown>,
  hasWorkspace: boolean,
): Promise<WriteOutcome> {
  const keyFields = spec.keyFields ?? ["id"];
  const where = Object.fromEntries(keyFields.map((f) => [f, data[f]]));
  const select = hasWorkspace ? { id: true, workspaceId: true } : { id: true };
  const existing = await delegate.findFirst({ where, select });
  if (existing) {
    if (hasWorkspace && existing.workspaceId !== ctx.workspaceId) return { kind: "other-workspace" };
    if (spec.onExisting === "keep") return { kind: "written", id: String(existing.id) };
    const { id, ...rest } = data;
    void id;
    await delegate.update({ where: { id: existing.id }, data: rest });
    return { kind: "written", id: String(existing.id) };
  }
  const created = await delegate.create({ data });
  return { kind: "written", id: String(created.id) };
}
