import { INTAKE_APPLIERS } from "./applier-registry";
import type { IntakeApplier } from "./intake-applier";

// The applier that writes one field, by its key. Null when no applier claims it.
export function resolveFieldApplier(fieldKey: string): IntakeApplier | null {
  return INTAKE_APPLIERS.find((applier) => applier.claimsField(fieldKey)) ?? null;
}
