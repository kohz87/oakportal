import type { MigrationContext } from "../context/types";
import { type Delegate } from "./delegate-for";
import type { TableSpec } from "./types";

export type WriteOutcome =
  | { kind: "written"; id: string; created: boolean; kept?: boolean }
  | { kind: "other-workspace" };

// Creates the row, or updates the row the key fields already find in this workspace. Keys default to the id.
// A row already in the bin keeps its bin time on a re-run, so a re-run does not restart the 30 days (S3). The late-link columns
// are left out of an update: a link that was set before stays until the late pass sets it again, never cleared by a re-run (S-2).
export async function writeTargetRow(
  ctx: MigrationContext,
  spec: TableSpec,
  delegate: Delegate,
  data: Record<string, unknown>,
  hasWorkspace: boolean,
  lateFields: readonly string[] = [],
): Promise<WriteOutcome> {
  const keyFields = spec.keyFields ?? ["id"];
  const where = Object.fromEntries(keyFields.map((f) => [f, data[f]]));
  const hasDeletedAt = "deletedAt" in data;
  const select = { id: true, ...(hasWorkspace ? { workspaceId: true } : {}), ...(hasDeletedAt ? { deletedAt: true } : {}) };
  const existing = await delegate.findFirst({ where, select });
  if (existing) {
    if (hasWorkspace && existing.workspaceId !== ctx.workspaceId) return { kind: "other-workspace" };
    if (spec.onExisting === "keep") return { kind: "written", id: String(existing.id), created: false, kept: true };
    const { id, ...rest } = data;
    void id;
    for (const field of lateFields) delete rest[field];
    if (hasDeletedAt && existing.deletedAt != null && rest.deletedAt != null) delete rest.deletedAt;
    await delegate.update({ where: { id: existing.id }, data: rest });
    return { kind: "written", id: String(existing.id), created: false };
  }
  const created = await delegate.create({ data });
  return { kind: "written", id: String(created.id), created: true };
}
