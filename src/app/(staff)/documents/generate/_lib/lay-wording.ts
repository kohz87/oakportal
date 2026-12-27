import { hasOwnWording } from "@/lib/live-doc/has-own-wording";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { refillLive } from "@/lib/live-doc/refill-live";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { liveSectionPiece } from "@/lib/live-doc/sections/live-section-piece";
import { unprintableKept } from "@/lib/live-doc/sections/unprintable-kept";
import { withNewWords } from "@/lib/live-doc/sections/with-new-words";
import type { GoneField } from "@/lib/live-doc/write-out-gone-fields";
import type { SetupDocument } from "@/server/generation/setup/open-setup-documents";
import { missingSections } from "./missing-sections";
import type { OpenedDocument } from "./setup-types";
import { withAnswers } from "./with-answers";
import { withAside } from "./with-aside";

// A document read again, with what somebody wrote in it before laid over it. was: as the page held it; kept: the wording that came with the batch, for a document not
// opened yet; order: the sections it should have. A Word template has no page here, so nothing can be written in it. Wording that does not fit the new text, or stands in a section with a place that can't print (unprintable), stays as it was, and is told (lost); that
// of a section that cannot be put in now is set aside with it. answers: the document's own, for a question that is not asked any more; onGone is told of each such question that had a place in the wording.
export function layWording(fresh: SetupDocument, was: OpenedDocument | undefined, kept: LiveDocument | undefined, order: readonly string[], answers: Readonly<Record<string, string>> = {}, onGone?: (gone: GoneField) => void): OpenedDocument {
  const next = { ...fresh, made: fresh.live, lost: false, aside: [] };
  const wrote = was ? (was.aside.length > 0 || hasOwnWording(was.made, was.live) ? withAside(was, order) : undefined) : kept;
  if (fresh.word || !wrote) return next;
  // Of another version of the template now (use-create-batch.ts): only what somebody wrote stays as it was.
  const isOther = was !== undefined && (was.version !== fresh.version || was.unprintable !== undefined);
  const mine = isOther ? withNewWords(was.made, wrote, fresh.live) : wrote;
  const unprintable = isOther ? unprintableKept(mine, fresh.live) : [];
  if (unprintable.length > 0) return { ...next, made: was!.made, live: wrote, lost: true, unprintable };
  const missing = missingSections(order, baseSectionIds(fresh.live.state));
  const aside = baseSectionIds(mine.state).filter((id) => missing.includes(id)).map((id) => liveSectionPiece(mine, id));
  const live = refillLive(fresh.live, withAnswers(mine, answers), onGone);
  return live ? { ...next, live, aside } : { ...next, made: was?.made ?? fresh.live, live: wrote, lost: true };
}
