import { visit } from "./visit-paths.mjs";
import { normalizeEntry } from "./normalize-entry.mjs";

// Visits every path at one width. Returns the number of checks made.
// Signed-out entries use their own browser context with no session.
export async function checkWidth(browser, width, entries, failures, warnings = []) {
  const signedIn = [];
  const signedOut = [];
  for (const raw of entries) {
    const entry = normalizeEntry(raw);
    (entry.signedOut ? signedOut : signedIn).push(entry);
  }
  let checks = 0;
  if (signedIn.length > 0) checks += await visit(browser, width, signedIn, failures, true, warnings);
  if (signedOut.length > 0) checks += await visit(browser, width, signedOut, failures, false, warnings);
  return checks;
}
