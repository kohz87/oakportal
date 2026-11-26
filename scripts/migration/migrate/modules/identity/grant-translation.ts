// Oakcloud permission resources (src/lib/rbac.ts) and the Oakportal resources they become. A resource with no entry is
// dropped and reported: a grant is never widened to a resource the person did not have it on.
export const RESOURCE_MAP: Record<string, readonly string[]> = {
  tenant: ["workspace"],
  user: ["users"],
  role: ["roles"],
  company: ["companies"],
  officer: ["companies"],
  shareholder: ["companies"],
  contact: ["contacts"],
  document: ["vault", "generation"],
  esigning: ["esigning"],
  audit_log: ["audit"],
  connector: ["connectors"],
  chart_of_accounts: ["coa"],
};

// Oakcloud actions and the Oakportal actions they become (MAPPING R12): export reads, import creates, manage is the four
// everyday actions (no approve).
export const ACTION_MAP: Record<string, readonly string[]> = {
  read: ["READ"],
  create: ["CREATE"],
  update: ["UPDATE"],
  delete: ["DELETE"],
  approve: ["APPROVE"],
  export: ["READ"],
  import: ["CREATE"],
  manage: ["READ", "CREATE", "UPDATE", "DELETE"],
};
