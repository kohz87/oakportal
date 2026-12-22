import type { IntakeKind } from "./intake-kind";

const LABELS: Record<IntakeKind, string> = {
  FORM: "Form",
  BIZFILE: "BizFile",
  DOCUMENT: "Document",
  EMAIL: "Email",
  AGENT: "Agent via MCP",
  AUTOMATION: "From automation",
};

// The pill text for one source, as the intake list shows it. An item from an automation names it (its sourceName).
export function intakeKindLabel(kind: IntakeKind, sourceName?: string): string {
  if (kind === "AUTOMATION" && sourceName) return LABELS.AUTOMATION + " " + sourceName;
  return LABELS[kind];
}
