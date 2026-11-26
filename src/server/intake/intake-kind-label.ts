import type { IntakeKind } from "./intake-kind";

const LABELS: Record<IntakeKind, string> = {
  FORM: "Form",
  BIZFILE: "BizFile",
  DOCUMENT: "Document",
  EMAIL: "Email",
  AGENT: "Agent via MCP",
};

// The pill text for one source, as the intake list shows it.
export function intakeKindLabel(kind: IntakeKind): string {
  return LABELS[kind];
}
