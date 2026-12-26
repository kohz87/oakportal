import { hasOwnWording } from "@/lib/live-doc/has-own-wording";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { refillLive } from "@/lib/live-doc/refill-live";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { liveSectionPiece } from "@/lib/live-doc/sections/live-section-piece";
import type { SetupDocument } from "@/server/generation/setup/open-setup-documents";
import { missingSections } from "./missing-sections";
import type { OpenedDocument } from "./setup-types";
import { withAside } from "./with-aside";

// A document read again, with what somebody wrote in it before laid over it. was: as the page held it; kept: the wording that came with the batch, for a document not
// opened yet; order: the sections it should have. A Word template has no page here, so nothing can be written in it. Wording that does not fit the new text stays as it was, and is told (lost); that
// of a section that cannot be put in now is set aside with it.
export function layWording(fresh: SetupDocument, was: OpenedDocument | undefined, kept: LiveDocument | undefined, order: readonly string[]): OpenedDocument {
  const next = { ...fresh, made: fresh.live, lost: false, aside: [] };
  const mine = was ? (was.aside.length > 0 || hasOwnWording(was.made, was.live) ? withAside(was, order) : undefined) : kept;
  if (fresh.word || !mine) return next;
  const missing = missingSections(order, baseSectionIds(fresh.live.state));
  const aside = baseSectionIds(mine.state).filter((id) => missing.includes(id)).map((id) => liveSectionPiece(mine, id));
  const live = refillLive(fresh.live, mine);
  return live ? { ...next, live, aside } : { ...next, made: was?.made ?? fresh.live, live: mine, lost: true };
}
