import { hasOwnWording } from "@/lib/live-doc/has-own-wording";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { refillLive } from "@/lib/live-doc/refill-live";
import type { SetupDocument } from "@/server/generation/setup/open-setup-documents";
import type { OpenedDocument } from "./setup-types";

// A document read again, with what somebody wrote in it before laid over it. was: as the page held it; kept: the wording that came with the batch, for a document not
// opened yet. A Word template has no page here, so nothing can be written in it. Wording that does not fit the new text stays as it was, and is told (lost).
export function layWording(fresh: SetupDocument, was: OpenedDocument | undefined, kept: LiveDocument | undefined): OpenedDocument {
  const { templateId, word, record, held, asks } = fresh;
  const next = { templateId, word, record, held, asks, made: fresh.live, live: fresh.live, lost: false };
  const mine = was ? (hasOwnWording(was.made, was.live) ? was.live : undefined) : kept;
  if (word || !mine) return next;
  const live = refillLive(fresh.live, mine);
  return live ? { ...next, live } : { ...next, made: was?.made ?? fresh.live, live: mine, lost: true };
}
