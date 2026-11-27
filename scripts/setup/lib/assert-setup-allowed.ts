import type { IdentityCounts } from "./first-admin-types";

// A fresh install has no users and no workspaces. Anything else needs --allow-existing, which then only adds what is missing.
export function assertSetupAllowed(counts: IdentityCounts, allowExisting: boolean): void {
  if (allowExisting) return;
  if (counts.users === 0 && counts.workspaces === 0) return;
  throw new Error(
    "The database already has " + counts.users + " user(s) and " + counts.workspaces + " workspace(s). " +
      "create-first-admin only sets up an empty install. Re-run with --allow-existing to add a missing workspace or Admin only.",
  );
}
