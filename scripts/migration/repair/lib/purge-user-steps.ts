import type { PurgeStep } from "./purge-types";

// The user rows to delete, after the workspace's own rows are gone. Sign-in data first (their Cascade is also the database's
// rule, but listing them puts them in the counts), then the user.
export function purgeUserSteps(): PurgeStep[] {
  const owned = ["UserPasswordHistory", "PasswordResetToken", "Session"];
  const steps: PurgeStep[] = owned.map((table) => ({ kind: "delete", table, where: 't."userId" = ANY($1::text[])', param: "users" }));
  steps.push({ kind: "delete", table: "User", where: 't."id" = ANY($1::text[])', param: "users" });
  return steps;
}
