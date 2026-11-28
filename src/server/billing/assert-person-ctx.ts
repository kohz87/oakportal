import type { Ctx } from "@/lib/ctx/types";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";

// Agents and Score never change billing: the bill is a person's decision. Reads are not affected.
export function assertPersonCtx(ctx: Ctx): void {
  assertNotAgent(ctx, "Agents cannot change billing. A person has to do this.");
}
