import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// The one "person only" guard for modules with no proposal flow: an agent (Score, MCP) is refused with the module's
// message; a person and a system ctx (a job holding the grant) pass. Services that need a signed-in person (identity
// admin) use assertSignedInPerson instead.
export function assertNotAgent(ctx: Ctx, message: string): void {
  if (ctx.actor === "agent") throw new PermissionError(message);
}
