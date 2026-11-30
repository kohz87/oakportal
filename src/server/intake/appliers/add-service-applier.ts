import type { IntakeApplier } from "./intake-applier";
import { applyAddService } from "./apply-add-service";
import { SERVICE_ADD_KEY, SERVICE_REASON_KEY, SERVICE_START_KEY, SERVICE_YEAR_KEY } from "./onboarding-field-keys";

const SERVICE_FIELD_KEYS: readonly string[] = [SERVICE_ADD_KEY, SERVICE_START_KEY, SERVICE_YEAR_KEY, SERVICE_REASON_KEY];

// An agent's add-service proposal: accepting its fields adds the service as the approving person.
export const addServiceApplier: IntakeApplier = {
  id: "add-service",
  claimsField: (fieldKey) => SERVICE_FIELD_KEYS.includes(fieldKey),
  async apply(ctx, proposal, fields) {
    await applyAddService(ctx, proposal, fields);
  },
};
