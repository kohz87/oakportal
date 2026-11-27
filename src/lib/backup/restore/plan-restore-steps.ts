import type { PrismaClient } from "@/generated/prisma/client";
import { planPurgeSteps } from "../../../../scripts/migration/repair/lib/purge-plan-steps";
import { REPLACED_MODELS } from "./restore-model-sets";
import type { RestorePlan } from "./restore-types";

// The restore plan for one workspace. It reuses the purge tool's plan (the foreign keys of the live schema, children before
// parents, circular links cleared first) and keeps only the steps for the models a restore replaces. The Workspace row, the
// identity rows (Membership, RolePermission, Session, JobRun), Role and AuditLog are never touched. Stored files that hold
// backups (WorkspaceBackup points at them) are never deleted. Rows go back in the reverse order, parents first.
export async function planRestoreSteps(db: PrismaClient): Promise<RestorePlan> {
  const full = await planPurgeSteps(db);
  const replaced = new Set(REPLACED_MODELS);
  const steps = full.steps
    .filter((step) => replaced.has(step.table))
    .map((step) =>
      step.table === "StoredFile" && step.kind === "delete"
        ? { ...step, where: step.where + ' AND NOT EXISTS (SELECT 1 FROM "WorkspaceBackup" wb WHERE wb."storedFileId" = t."id")' }
        : step,
    );
  const deleted = steps.filter((step) => step.kind === "delete").map((step) => step.table);
  for (const model of REPLACED_MODELS) {
    if (!deleted.includes(model)) throw new Error("The restore plan has no step for " + model + ".");
  }
  const cycleColumns = new Map<string, string[]>();
  for (const step of steps) {
    if (step.kind !== "clear" || !step.column) continue;
    cycleColumns.set(step.table, [...(cycleColumns.get(step.table) ?? []), step.column]);
  }
  const userRefs = full.fks
    .filter((fk) => fk.refTable === "User" && replaced.has(fk.table) && fk.columns.length === 1)
    .map((fk) => ({ table: fk.table, column: fk.columns[0]!.name, notNull: fk.columns[0]!.notNull, cascade: fk.onDelete === "c" }));
  return { steps, insertOrder: [...deleted].reverse(), cycleColumns, userRefs };
}
