import type { MigrationContext, ModuleResult } from "../../context/types";
import { SOURCE_IDENTITY } from "../../source-map/source-identity";
import { delegateFor } from "../../engine/delegate-for";
import { emptyResult } from "../../engine/empty-result";
import { ROLE_RANK } from "./role-rank";

// Oakcloud role names that differ from the seeded Oakportal role names.
const ROLE_RENAMES: Record<string, string> = {};

// Each user gets their highest-ranked workspace role (D-15), on the first run only: memberships that already exist are kept (N10). Company-scoped role assignments are dropped (D-13) and
// listed in the report for an Admin to re-grant.
export async function migrateMemberships(ctx: MigrationContext): Promise<ModuleResult> {
  const result = emptyResult("identity");
  const ura = SOURCE_IDENTITY.UserRoleAssignment;
  const role = SOURCE_IDENTITY.Role;
  const assignments = await ctx.source.readTable({
    table: ura.table,
    columns: [ura.cols.id, ura.cols.userId, ura.cols.roleId, ura.cols.companyId],
    orderBy: [ura.cols.id],
  });
  const roles = await ctx.source.readTable({
    table: role.table,
    columns: [role.cols.id, role.cols.name],
    tenant: { column: role.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
  });
  const roleNames = new Map(roles.map((r) => [String(r[role.cols.id]), String(r[role.cols.name])]));
  // An assignment counts only when its role belongs to this tenant (the same rule the join applied).
  const rows = assignments.flatMap((a) => {
    const roleName = roleNames.get(String(a[ura.cols.roleId]));
    if (roleName === undefined) return [];
    const companyId = a[ura.cols.companyId];
    return [{ id: String(a[ura.cols.id]), userId: String(a[ura.cols.userId]), roleName, companyId: companyId === null ? null : String(companyId) }];
  });
  const rankOf = (name: string): number => {
    const i = (ROLE_RANK as readonly string[]).indexOf(name);
    return i === -1 ? ROLE_RANK.length : i;
  };
  const best = new Map<string, string>();
  for (const row of rows) {
    if (row.companyId !== null) {
      ctx.warnings.push({ module: "identity", table: "Membership", sourceId: row.id, message: "company-scoped role dropped (D-13); re-grant workspace-wide if needed" });
      result.skipped += 1;
      continue;
    }
    const name = ROLE_RENAMES[row.roleName] ?? row.roleName;
    const current = best.get(row.userId);
    if (current === undefined || rankOf(name) < rankOf(current)) best.set(row.userId, name);
  }
  result.read = rows.length;
  const membership = delegateFor(ctx, "Membership");
  const roleDelegate = delegateFor(ctx, "Role");
  const unknownRoles = new Set<string>();
  // H7: a workspace that was already in Oakportal never gets memberships from a run. A person an Admin removed must not come back,
  // and a crafted backup must not make its uploader a member. They are listed in the report for an Admin to add by hand.
  if (ctx.workspaceExisted === true) {
    // People who are already members are kept as they are (counted as written, so a re-run verifies); only the missing ones are listed.
    const missing: string[] = [];
    let kept = 0;
    for (const [userId] of best) {
      const targetUser = ctx.copied.get("User")?.get(userId);
      if (targetUser === undefined) {
        result.skipped += 1;
        continue;
      }
      const existing = await membership.findFirst({ where: { userId: targetUser, workspaceId: ctx.workspaceId }, select: { id: true } });
      if (existing) kept += 1;
      else missing.push(userId);
    }
    result.written += kept;
    result.skipped += missing.length;
    if (missing.length > 0) {
      const shown = missing.slice(0, 20).join(", ") + (missing.length > 20 ? " and " + (missing.length - 20) + " more" : "");
      ctx.warnings.push({
        module: "identity",
        table: "Membership",
        sourceId: null,
        message: missing.length + " member(s) in the backup were not added because this workspace already exists in Oakportal (Oakcloud user ids: " + shown + "). Add them in Settings, Members if they should be there.",
      });
    }
    result.tables.Membership = { read: rows.length, written: kept, skipped: result.skipped, reasons: missing.length > 0 ? { "workspace already exists": missing.length } : {}, kept };
    return result;
  }

  for (const [userId, roleName] of best) {
    const targetUser = ctx.copied.get("User")?.get(userId);
    if (targetUser === undefined) {
      result.skipped += 1;
      continue;
    }
    const targetRole = await roleDelegate.findFirst({ where: { workspaceId: ctx.workspaceId, name: roleName }, select: { id: true } });
    // A dry run has no seeded roles yet: a role the seed will create counts as planned.
    if (!targetRole && ctx.dryRun && (ROLE_RANK as readonly string[]).includes(roleName)) {
      result.written += 1;
      continue;
    }
    if (!targetRole) {
      result.skipped += 1;
      if (!unknownRoles.has(roleName)) {
        unknownRoles.add(roleName);
        ctx.warnings.push({ module: "identity", table: "Membership", sourceId: null, message: "role has no Oakportal role of that name; members left out" });
      }
      continue;
    }
    if (!ctx.dryRun) {
      const existing = await membership.findFirst({ where: { userId: targetUser, workspaceId: ctx.workspaceId }, select: { id: true } });
      // N10: an existing membership is kept as it is. A re-run must not undo a role change an Admin made after cut-over.
      if (!existing) await membership.create({ data: { userId: targetUser, workspaceId: ctx.workspaceId, roleId: targetRole.id, status: "ACTIVE" } });
    }
    result.written += 1;
  }
  result.tables.Membership = { read: rows.length, written: result.written, skipped: result.skipped, reasons: {} };
  return result;
}
