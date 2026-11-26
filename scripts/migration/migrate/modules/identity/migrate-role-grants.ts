import type { MigrationContext, ModuleResult } from "../../context/types";
import { delegateFor } from "../../engine/delegate-for";
import { emptyResult } from "../../engine/empty-result";
import { SOURCE_IDENTITY } from "../../source-map/source-identity";
import { SOURCE_SETUP } from "../../source-map/source-setup";
import { migratedId } from "../../transform/storage-id";
import { translateGrant } from "./translate-grant";

// RolePermission for the custom roles copied in this run (R12). A grant row joins Oakcloud's permission catalogue to the
// role. Seeded roles keep their Oakportal grants, so their rows are not read. Duplicates (manage overlaps read) are
// written once, and a grant with no Oakportal equivalent is reported and left out.
export async function migrateRoleGrants(ctx: MigrationContext): Promise<ModuleResult> {
  const result = emptyResult("identity");
  const warningsBefore = ctx.warnings.length;
  const rp = SOURCE_SETUP.RolePermission;
  const perm = SOURCE_SETUP.Permission;
  const role = SOURCE_IDENTITY.Role;
  const rows = await ctx.source.query<{ roleId: string; resource: string; action: string }>(
    `SELECT rp."${rp.cols.roleId}" AS "roleId", p."${perm.cols.resource}" AS resource, p."${perm.cols.action}" AS action
     FROM "${rp.table}" rp
     JOIN "${perm.table}" p ON p."${perm.cols.id}" = rp."${rp.cols.permissionId}"
     JOIN "${role.table}" r ON r."${role.cols.id}" = rp."${rp.cols.roleId}"
     WHERE r."${role.cols.tenantId}" = $1
     ORDER BY rp."${rp.cols.roleId}", p."${perm.cols.resource}", p."${perm.cols.action}"`,
    [ctx.sourceTenantId],
  );
  const grants = delegateFor(ctx, "RolePermission");
  const seen = new Set<string>();
  const unknown = new Set<string>();
  for (const row of rows) {
    const targetRole = ctx.copied.get("Role")?.get(row.roleId);
    if (targetRole === undefined) continue;
    result.read += 1;
    const translated = translateGrant(row.resource, row.action);
    if (translated === null) {
      result.skipped += 1;
      const label = row.resource + ":" + row.action;
      if (!unknown.has(label)) {
        unknown.add(label);
        ctx.warnings.push({ module: "identity", table: "RolePermission", sourceId: row.roleId, message: "grant " + label + " has no Oakportal equivalent; left out" });
      }
      continue;
    }
    for (const grant of translated) {
      const key = targetRole + "|" + grant.resource + "|" + grant.action;
      if (seen.has(key)) continue;
      seen.add(key);
      if (!ctx.dryRun) {
        const found = await grants.findFirst({ where: { roleId: targetRole, resource: grant.resource, action: grant.action }, select: { id: true } });
        if (!found) {
          await grants.create({ data: { id: migratedId(ctx.workspaceId, "grant:" + key), roleId: targetRole, resource: grant.resource, action: grant.action } });
        }
      }
      result.written += 1;
    }
  }
  result.warnings = ctx.warnings.slice(warningsBefore);
  result.tables.RolePermission = { read: result.read, written: result.written, skipped: result.skipped, reasons: {} };
  return result;
}
