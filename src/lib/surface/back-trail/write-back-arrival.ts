/** Where the page on screen is noted when a Back button led to it. */
export const BACK_ARRIVAL_KEY = "oakportal.arrived";

/** Notes the page a Back button led to, as "<scope>:<path>", or null for a page reached any other way. */
export function writeBackArrival(landing: string | null): void {
  try {
    if (landing === null) window.sessionStorage.removeItem(BACK_ARRIVAL_KEY);
    else window.sessionStorage.setItem(BACK_ARRIVAL_KEY, landing);
  } catch {
    // Storage is not available: lists start at their first page.
  }
}
