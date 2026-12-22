import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { EnableRefusedError } from "./enable-refused-error";
import { findEnableProblems } from "./find-enable-problems";
import { loadAutomation } from "./load-automation";
import { automationIdSchema } from "./schemas";
import { turnOnInTransaction } from "./turn-on-in-transaction";

// Turns an automation on for the person who turns it on (see turnOnInTransaction). Refuses with the list of problems when anything is not ready.
export async function enableAutomation(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "Automations can only be turned on by a person.");
  const { automationId } = parseOrThrow(automationIdSchema, input);
  await requirePermission(ctx, "automations", "approve");
  if (ctx.userId === null) throw new PermissionError("Sign in as a member to turn this on.");
  const automation = await loadAutomation(ctx, automationId);
  if (automation.status === "ENABLED") throw new ConflictError("This automation is already on.");
  const problems = await findEnableProblems(ctx, automationId);
  if (problems.length > 0) throw new EnableRefusedError(problems);
  return getScopedDb(ctx).$transaction((tx) => turnOnInTransaction(tx, ctx, automation));
}
