import { LIVE_STATUSES } from "@/server/esigning/live-statuses";
import { headerCopySigner } from "./header-copy-signer";
import { shownDeliveryMethod } from "./shown-delivery-method";

// What the envelope page shows about signing links: the card on every live envelope (email too: it is the per-signer copy path),
// whom the header button is for, and how a link reaches a signer from this install.
export function envelopeLinkView<R extends { type: string; status: string; linkAvailable: boolean }>(
  envelope: { status: Parameters<typeof LIVE_STATUSES.includes>[0]; deliveryMethod: string; recipients: readonly R[] },
  transportKind: string | null,
): { showCard: boolean; headerSigner: R | null; sendsBy: string } {
  const live = LIVE_STATUSES.includes(envelope.status);
  return {
    showCard: live,
    headerSigner: live ? headerCopySigner(envelope.recipients) : null,
    sendsBy: shownDeliveryMethod(envelope.deliveryMethod, transportKind),
  };
}
