import type { IntakeSourceKind, ProposalSource } from "@/generated/prisma/client";

export const INTAKE_KINDS = ["FORM", "BIZFILE", "DOCUMENT", "EMAIL", "AGENT"] as const;
export type IntakeKind = (typeof INTAKE_KINDS)[number];

// Proposals written before the intake inbox have no sourceKind. Agent and Score writes come from AGENT or SCORE.
export function intakeKindOf(row: { sourceKind: IntakeSourceKind | null; source: ProposalSource }): IntakeKind {
  if (row.sourceKind) return row.sourceKind;
  switch (row.source) {
    case "FORM":
      return "FORM";
    case "BIZFILE":
      return "BIZFILE";
    case "DOCUMENT":
      return "DOCUMENT";
    case "EMAIL":
      return "EMAIL";
    default:
      return "AGENT";
  }
}
