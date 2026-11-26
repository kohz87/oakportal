import type { MigrationContext, ModuleResult } from "../../context/types";
import { mergeResults } from "../../engine/merge-results";
import { runSpecs } from "../../engine/run-specs";
import { IDENTITY_SPECS } from "./identity-specs";
import { ROLE_SPECS } from "./identity-role-specs";
import { migrateMemberships } from "./migrate-memberships";
import { migrateRoleGrants } from "./migrate-role-grants";

// Identity: users (matched by email), custom roles and their grants, then each user's membership in the target workspace.
export async function migrateIdentity(ctx: MigrationContext): Promise<ModuleResult> {
  const users = await runSpecs(ctx, "identity", IDENTITY_SPECS);
  const roles = await runSpecs(ctx, "identity", ROLE_SPECS);
  const grants = await migrateRoleGrants(ctx);
  const memberships = await migrateMemberships(ctx);
  return mergeResults("identity", [users, roles, grants, memberships]);
}
