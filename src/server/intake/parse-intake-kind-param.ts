import { INTAKE_KINDS, type IntakeKind } from "./intake-kind";

// Reads the ?source= search parameter. Anything unknown means "All" (null).
export function parseIntakeKindParam(value: string | undefined): IntakeKind | null {
  return INTAKE_KINDS.find((kind) => kind === value) ?? null;
}
