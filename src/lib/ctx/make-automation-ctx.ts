import { PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { automationOwnerByCtx } from "./automation-owner-store";

// The name written on audit entries and shown in run history: Automation "<name>".
const MAX_ACTOR_NAME = 200;

// A system ctx for one automation step. It has the grants the step needs and records the owner it acts for. The owner check
// (assertOwnerMayRun) runs before this is built; a missing owner is refused here too.
export function makeAutomationCtx(
  workspaceId: string,
  automation: { id: string; name: string; ownerUserId: string | null },
  runId: string,
  grants: readonly string[],
): Ctx {
  if (!automation.ownerUserId) throw new PermissionError("This automation has no member to act for.");
  const actorName = ('Automation "' + automation.name + '"').slice(0, MAX_ACTOR_NAME);
  const ctx = makeSystemCtx(workspaceId, actorName, grants);
  automationOwnerByCtx.set(ctx, { automationId: automation.id, ownerUserId: automation.ownerUserId, runId });
  return ctx;
}
