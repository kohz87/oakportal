import { randomPublicCode } from "./random-public-code";

// The public id of one signature, for example SIG-4M8T-WQ2C.
export function generateSignatureId(): string {
  return randomPublicCode("SIG");
}
