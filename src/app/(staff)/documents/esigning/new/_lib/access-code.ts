import type { AccessChoice } from "./wizard-types";

// True when each signer must enter a one-time code before they can sign.
export function requiresAccessCode(access: AccessChoice): boolean {
  return access === "code";
}
