import { AUDIT_SPECS } from "./audit/audit-specs";
import { CRM_SPECS } from "./crm/crm-specs";
import { DOCS_SPECS } from "./docs/docs-specs";
import { ESIGNING_SPECS } from "./esigning/esigning-specs";
import { FORMS_SPECS } from "./forms/forms-specs";
import { IDENTITY_SPECS } from "./identity/identity-specs";
import { ROLE_SPECS } from "./identity/identity-role-specs";
import { SETUP_SPECS } from "./setup/setup-specs";
import { MONEY_SPECS } from "./money/money-specs";
import { TASK_SPECS } from "./work/work-task-specs";
import { WORK_SPECS } from "./work/work-specs";

// Every Prisma model some module copies. A parent outside this set is cleared instead of skipping the row.
export function scopeModels(): Set<string> {
  const all = [...IDENTITY_SPECS, ...ROLE_SPECS, ...CRM_SPECS, ...SETUP_SPECS, ...WORK_SPECS, ...TASK_SPECS, ...DOCS_SPECS, ...ESIGNING_SPECS, ...FORMS_SPECS, ...MONEY_SPECS, ...AUDIT_SPECS];
  return new Set(["Workspace", "Membership", "Role", ...all.map((s) => s.target)]);
}
