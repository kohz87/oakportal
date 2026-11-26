import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Agents and Score never change connectors or their secrets. A person has to do it.
export function assertPersonConnector(ctx: Ctx): void {
  if (ctx.actor === "agent") {
    throw new PermissionError("Agents cannot change connectors. A person has to do this.");
  }
}
