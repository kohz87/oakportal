import type { ModuleResult } from "../context/types";
import type { SourceTenant } from "../source/list-source-tenants";

// A workspace that was copied (or planned, in a dry run) and can now be verified.
export interface MigratedWorkspace {
  tenant: SourceTenant;
  slug: string;
  results: ModuleResult[];
}
