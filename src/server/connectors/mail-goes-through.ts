import type { Ctx } from "@/lib/ctx/types";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";

// True when the next real mail of this workspace would go through Graph using this connector: the very choice sendMail makes.
export async function mailGoesThrough(ctx: Ctx, connectorId: string): Promise<boolean> {
  const transport = await resolveMailTransport(ctx).catch(() => null);
  return transport?.kind === "graph" && transport.setup.connectorId === connectorId;
}
