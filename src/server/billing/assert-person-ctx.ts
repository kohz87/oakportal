import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

// Agents and Score never change billing: the bill is a person's decision. Reads are not affected.
export function assertPersonCtx(ctx: Ctx): void {
  if (ctx.actor === "agent") {
    throw new PermissionError("Agents cannot change billing. A person has to do this.");
  }
}
