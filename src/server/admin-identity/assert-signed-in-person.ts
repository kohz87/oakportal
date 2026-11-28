// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Users and roles are managed by signed-in people only. Agents and Score never reach these services.
export function assertSignedInPerson(ctx: Ctx): void {
  if (ctx.actor !== "person" || ctx.userId === null) {
    throw new PermissionError("Only a signed-in person can manage users and roles.");
  }
}
