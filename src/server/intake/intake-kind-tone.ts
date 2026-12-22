import type { PillTone } from "@/components/ui/Pill";
import type { IntakeKind } from "./intake-kind";

const TONES: Record<IntakeKind, PillTone> = {
  FORM: "blue",
  BIZFILE: "violet",
  DOCUMENT: "grey",
  EMAIL: "grey",
  AGENT: "amber",
  AUTOMATION: "grey",
};

// The colour of the source pill (mockup: Form blue, BizFile violet, Document and Email grey, Agent amber; automation grey).
export function intakeKindTone(kind: IntakeKind): PillTone {
  return TONES[kind];
}
