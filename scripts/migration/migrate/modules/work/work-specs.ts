import { SOURCE_WORK } from "../../source-map/source-work";
import type { TableSpec } from "../../engine/types";

// Service catalogue, business calendar, deadline rules, client services and their deadlines.
// Every table is copied as it is; a row whose parent was not copied is skipped and counted.
const WORK_MODELS = [
  "ServiceFamily",
  "ServiceVariant",
  "BusinessCalendar",
  "BusinessHoliday",
  "DeadlineRule",
  "DeadlineRuleVersion",
  "DeadlineRuleParameterDefinition",
  "DeadlineMilestoneTemplate",
  "ServiceVariantDeadlineRule",
  "ClientService",
  "ClientServiceDeadlineRule",
  "ServiceCycle",
  "CompanyFinancialPeriod",
  "DeadlineOccurrence",
] as const;

// R15: a completed deadline keeps its Oakcloud notes as the proof note, prefixed so the origin is clear.
// The current-version pointer is set after the versions exist (linkCurrentVersions), because the two tables point at each other.
const DEADLINE_RULE: TableSpec = {
  target: "DeadlineRule",
  source: "DeadlineRule",
  map: SOURCE_WORK,
  scope: "tenant",
  rules: [{ to: "currentVersionId", transform: () => null }],
};

const DEADLINE_OCCURRENCE: TableSpec = {
  target: "DeadlineOccurrence",
  source: "DeadlineOccurrence",
  map: SOURCE_WORK,
  scope: "tenant",
  rules: [
    {
      to: "closedProofNote",
      transform: (_v, row) => (row.completedAt && row.notes ? "Migrated from Oakcloud: " + String(row.notes) : null),
    },
  ],
};

export const WORK_SPECS: TableSpec[] = WORK_MODELS.map((name) =>
  name === "DeadlineOccurrence"
    ? DEADLINE_OCCURRENCE
    : name === "DeadlineRule"
      ? DEADLINE_RULE
      : name === "ClientService"
        ? { target: name, source: name, map: SOURCE_WORK, scope: "tenant", deferParents: ["agreementId", "agreementItemId"] }
        : { target: name, source: name, map: SOURCE_WORK, scope: "tenant" },
);
