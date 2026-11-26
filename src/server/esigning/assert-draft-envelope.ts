import { assertEnvelopeState } from "./assert-envelope-state";

// Only a draft can be edited; a sent envelope is changed by voiding it or correcting a signer.
export function assertDraftEnvelope(envelope: { status: string }): void {
  assertEnvelopeState(envelope, ["DRAFT"], "Only a draft envelope can be changed. This one has been sent.");
}
