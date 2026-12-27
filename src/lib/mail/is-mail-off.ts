import type { Ctx } from "@/lib/ctx/types";
import { resolveMailTransport } from "./resolve-mail-transport";

// Email is not set up: a mail goes to the local outbox and to nobody. When the way out cannot be read it counts as set up, as the sending code takes it.
export async function isMailOff(ctx: Ctx): Promise<boolean> {
  return (await resolveMailTransport(ctx).catch(() => null))?.kind === "outbox";
}
