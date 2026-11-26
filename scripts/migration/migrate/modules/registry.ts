import type { MigrationContext, ModuleResult } from "../context/types";
import { migrateIdentity } from "./identity/migrate-identity";
import { migrateCrm } from "./crm/migrate-crm";
import { migrateSetup } from "./setup/migrate-setup";
import { migrateWork } from "./work/migrate-work";
import { migrateDocs } from "./docs/migrate-docs";
import { migrateEsigning } from "./esigning/migrate-esigning";
import { migrateForms } from "./forms/migrate-forms";
import { migrateMoney } from "./money/migrate-money";
import { migrateAudit } from "./audit/migrate-audit";
import type { ModuleName } from "../cli/parse-args";

export interface ModuleEntry {
  name: ModuleName;
  run: (ctx: MigrationContext) => Promise<ModuleResult>;
}

// Dependency order: parents before children. Audit last, so it can point at every copied row.
export const MODULES: ModuleEntry[] = [
  { name: "identity", run: migrateIdentity },
  { name: "crm", run: migrateCrm },
  { name: "setup", run: migrateSetup },
  { name: "work", run: migrateWork },
  { name: "docs", run: migrateDocs },
  { name: "esigning", run: migrateEsigning },
  { name: "forms", run: migrateForms },
  { name: "money", run: migrateMoney },
  { name: "audit", run: migrateAudit },
];
