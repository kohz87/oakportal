import type { Ctx } from "@/lib/ctx/types";
import { chooseMailTransport } from "./choose-mail-transport";
import { loadGraphMailSetup } from "./load-graph-mail-setup";
import type { MailTransport } from "./transport-types";

// The transport for the next mail of this workspace. Both entry points (sendMail and sendQueuedMail) use it. An explicit
// MAIL_MODE=outbox skips the connector lookup.
export async function resolveMailTransport(ctx: Ctx): Promise<MailTransport> {
  const mode = process.env.MAIL_MODE;
  if ((mode ?? "").trim().toLowerCase() === "outbox") return chooseMailTransport(mode, null);
  return chooseMailTransport(mode, await loadGraphMailSetup(ctx));
}
