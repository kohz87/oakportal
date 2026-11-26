import { INTAKE_APPLIERS } from "./applier-registry";
import type { IntakeApplier } from "./intake-applier";

// The applier that writes a whole agent proposal of this resource. Null means approving is not possible: reject only.
export function resolveResourceApplier(resource: string): IntakeApplier | null {
  return INTAKE_APPLIERS.find((applier) => applier.wholeResource === resource) ?? null;
}
