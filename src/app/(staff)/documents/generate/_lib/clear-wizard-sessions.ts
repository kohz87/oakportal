import { WIZARD_SESSION_PREFIX } from "./wizard-session-key";

// Forgets every kept batch in this browser tab (sign-out and workspace switch).
export function clearWizardSessions(): void {
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);
      if (key?.startsWith(WIZARD_SESSION_PREFIX)) keys.push(key);
    }
    for (const key of keys) window.sessionStorage.removeItem(key);
  } catch {
    // Storage is not available: nothing was kept.
  }
}
