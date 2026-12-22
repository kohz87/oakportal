import type { IntakeKind } from "./intake-kind";

const PLURALS: Record<IntakeKind, string> = {
  FORM: "Forms",
  BIZFILE: "BizFiles",
  DOCUMENT: "Documents",
  EMAIL: "Emails",
  AGENT: "Agents",
  AUTOMATION: "Automations",
};

// The filter chip text for one source.
export function intakeKindPlural(kind: IntakeKind): string {
  return PLURALS[kind];
}
