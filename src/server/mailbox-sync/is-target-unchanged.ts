import type { Ctx } from "@/lib/ctx/types";
import { loadMailboxTarget } from "./load-mailbox-target";
import type { MailboxTarget } from "./mailbox-target";

// Whether the workspace's mailbox settings still read the same mailbox through the same connector: the connector is still enabled, Read
// email is still on and the address is the same. A running sync asks after each page and stops when it is false, so a mailbox that was
// changed or switched off mid-run is not read any further.
export async function isTargetUnchanged(ctx: Ctx, target: MailboxTarget): Promise<boolean> {
  const now = await loadMailboxTarget(ctx);
  return now !== null && now.connectorId === target.connectorId && now.mailbox.toLowerCase() === target.mailbox.toLowerCase();
}
