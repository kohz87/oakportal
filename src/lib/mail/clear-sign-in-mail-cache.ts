import { signInMailCache } from "./sign-in-mail-cache";

// Forgets the cached sign-in answer; called when a connector is saved, enabled or made default, and by tests.
export function clearSignInMailCache(): void {
  signInMailCache.entry = null;
}
