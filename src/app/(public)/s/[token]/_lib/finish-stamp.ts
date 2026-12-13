import type { SignerFinish } from "@/server/esigning/public/load-signer-finish";
import type { SigningPageState } from "@/server/esigning/public/signing-page-state";

// A short text that changes when the finish screen would change. The status poll compares it to decide whether to refresh.
export function finishStamp(state: SigningPageState, finish: SignerFinish | null): string {
  return state + ":" + (finish ? finish.phase + ":" + finish.othersLeft + ":" + finish.files.length : "");
}
