import type { RevealPhase } from "./use-reveal-flow";

// A reply from the server is shown only if it answers the latest request and the person is still at the reason step.
// A reply that comes after Cancel, a newer request or the component going away is dropped.
export function shouldApplyReveal(requestId: number, latestRequestId: number, phase: RevealPhase): boolean {
  return requestId === latestRequestId && phase === "asking";
}
