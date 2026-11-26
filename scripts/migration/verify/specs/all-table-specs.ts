import type { TableSpec } from "../../migrate/engine/types";
import { AUDIT_SPECS } from "../../migrate/modules/audit/audit-specs";
import { CRM_SPECS } from "../../migrate/modules/crm/crm-specs";
import { DOCS_SPECS } from "../../migrate/modules/docs/docs-specs";
import { ESIGNING_SPECS } from "../../migrate/modules/esigning/esigning-specs";
import { FORMS_SPECS } from "../../migrate/modules/forms/forms-specs";
import { IDENTITY_SPECS } from "../../migrate/modules/identity/identity-specs";
import { ROLE_SPECS } from "../../migrate/modules/identity/identity-role-specs";
import { MONEY_SPECS } from "../../migrate/modules/money/money-specs";
import { SETUP_SPECS } from "../../migrate/modules/setup/setup-specs";
import { TASK_SPECS } from "../../migrate/modules/work/work-task-specs";
import { WORK_SPECS } from "../../migrate/modules/work/work-specs";

export interface ModuleSpec {
  module: string;
  spec: TableSpec;
}

// Every table spec the migrator runs, grouped as its modules run them (DOCS_SPECS and ESIGNING_SPECS already include
// their extra specs). The order is the migrator's module order.
export function allTableSpecs(): ModuleSpec[] {
  const groups: [string, TableSpec[]][] = [
    ["identity", [...IDENTITY_SPECS, ...ROLE_SPECS]],
    ["crm", CRM_SPECS],
    ["setup", SETUP_SPECS],
    ["work", [...WORK_SPECS, ...TASK_SPECS]],
    ["docs", DOCS_SPECS],
    ["esigning", ESIGNING_SPECS],
    ["forms", FORMS_SPECS],
    ["money", MONEY_SPECS],
    ["audit", AUDIT_SPECS],
  ];
  return groups.flatMap(([module, specs]) => specs.map((spec) => ({ module, spec })));
}
