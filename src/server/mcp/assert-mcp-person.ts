import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// MCP settings and tokens are set by a signed-in person, never by an agent. Returns the person's user id.
export function assertMcpPerson(ctx: Ctx): string {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change MCP settings.");
  if (ctx.userId === null) throw new PermissionError("Sign in to change MCP settings.");
  return ctx.userId;
}
