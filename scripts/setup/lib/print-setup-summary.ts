import type { FirstAdminResult } from "./first-admin-types";

// Prints what was done. A password is printed only when this run generated it, and only here. With starterSetPending the summary
// (and the password) is printed before the starter set is seeded, so a failing seed cannot lose a password nobody saw.
export function printSetupSummary(result: FirstAdminResult, target: string, starterSet: readonly string[] = [], starterSetPending = false): void {
  const lines = [
    "First-admin setup on " + target + ":",
    "  Workspace " + result.workspaceSlug + ": " + (result.workspaceCreated ? "created" : "already there (name and roles left as they were)"),
    "  Admin account: " + (result.userCreated ? "created" : "already there"),
    "  Admin membership: " + (result.membershipCreated ? "added (ACTIVE, Admin role)" : "already there, nothing changed"),
  ];
  if (result.nothingChanged) lines.push("  Nothing to do: the workspace and the Admin are already set up.");
  else if (result.userCreated) lines.push("  The Admin must change the password at first sign-in (mustChangePassword is set).");
  else lines.push("  The account already existed, so its password was not changed.");
  if (starterSetPending) {
    lines.push("  Adding the Singapore starter set next. If that fails, the Admin above is already saved: re-run with --allow-existing --with-starter-set.");
  }
  if (starterSet.length > 0) lines.push("  Singapore starter set added:", ...starterSet.map((line) => "    " + line));
  if (result.generatedPassword !== null) {
    lines.push("", "Generated password (shown once, and only its hash is stored):", "  " + result.generatedPassword);
  }
  console.log(lines.join("\n"));
}
