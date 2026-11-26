import { ROLE_NAMES } from "../../../../../prisma/seed-data/roles";
import { SOURCE_IDENTITY } from "../../source-map/source-identity";
import type { TableSpec } from "../../engine/types";

const SEEDED = new Set<string>(ROLE_NAMES);

// Custom roles only. Oakcloud's system roles, and any role named like one of Oakportal's seeded roles, are matched by
// name to the seeded role (which keeps its Oakportal grants), so they are not written here.
export const ROLE_SPECS: TableSpec[] = [
  {
    target: "Role",
    source: "Role",
    map: SOURCE_IDENTITY,
    scope: "tenant",
    rules: [
      { to: "description", transform: (v) => (typeof v === "string" ? v : "") },
      { to: "isSystem", transform: () => false },
    ],
    skip: (row) => {
      if (row.isSystem === true || (typeof row.systemRoleType === "string" && row.systemRoleType !== "")) return "system role: matched to the seeded role of that name";
      return SEEDED.has(String(row.name)) ? "named like a seeded role: members use the seeded role" : null;
    },
  },
];
