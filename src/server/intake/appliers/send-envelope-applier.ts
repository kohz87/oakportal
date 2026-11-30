import type { IntakeApplier } from "./intake-applier";
import { applySendEnvelope } from "./apply-send-envelope";
import { ENVELOPE_SEND_KEY } from "./onboarding-field-keys";

// An agent's envelope send. Accepting it sends the envelope as the approving person (needs esigning:update).
export const sendEnvelopeApplier: IntakeApplier = {
  id: "send-envelope",
  claimsField: (fieldKey) => fieldKey === ENVELOPE_SEND_KEY,
  async apply(ctx, proposal, fields) {
    await applySendEnvelope(ctx, proposal, fields);
  },
};
