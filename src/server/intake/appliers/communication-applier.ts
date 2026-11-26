import { logCommunication } from "@/server/communication/log-communication";
import type { IntakeApplier } from "./intake-applier";
import { toLogCommunicationInput } from "./to-log-communication-input";

// An agent's communication log: approving it logs the communication as the approving person.
export const communicationApplier: IntakeApplier = {
  id: "communication-log",
  wholeResource: "communication",
  claimsField: () => false,
  async apply(ctx, proposal) {
    await logCommunication(ctx, toLogCommunicationInput(proposal.changes));
  },
};
