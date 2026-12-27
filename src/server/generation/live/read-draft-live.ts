import type { GeneratedDocument } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { EffectiveDateChange } from "@/lib/live-doc/effective-date-change-text";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { withEffectiveDate } from "@/lib/live-doc/with-effective-date";
import { ownValue } from "@/lib/own-value";
import { EFFECTIVE_DATE_KEY, TYPED_FOR_IT } from "@/lib/templates/agreement/is-signing-words";
import type { EffectiveDateSaid, EffectiveDateSources } from "@/lib/templates/agreement/say-effective-date";
import { loadEffectiveDates } from "../agreement/load-effective-dates";
import { readStoredLive } from "./read-stored-live";
import { repairDraft } from "./repair-draft";

export type DraftLive = { live: LiveDocument | null; repaired: boolean; mended: boolean; date: EffectiveDateChange | null };

// A stored document as it opens, null without live fields. A draft made from an old conversion has its dates and resolutions as they should be, and its effective date is the one its agreement or a person gives today
// (with-effective-date.ts): whoever shows, prints, saves or finalises a draft reads it here, so that all of them mean the same text. repaired: it prints otherwise than it was printed last, which nobody has seen before it is
// opened, because of the old conversion (mended), the effective date (date), or both. Nothing is written, and what is finalised is given as it is. known: the dates of many documents, when they were read together.
export async function readDraftLive(ctx: Ctx, doc: Pick<GeneratedDocument, "id" | "status" | "templateId" | "contentJson" | "liveState">, known?: ReadonlyMap<string, EffectiveDateSources>): Promise<DraftLive> {
  const stored = readStoredLive(doc);
  if (!stored || doc.status !== "DRAFT") return { live: stored, repaired: false, mended: false, date: null };
  const repaired = await repairDraft(getScopedDb(ctx), doc.templateId, stored);
  const was = ownValue(repaired.state.fields, EFFECTIVE_DATE_KEY);
  const live = was ? withEffectiveDate(repaired, (known ?? (await loadEffectiveDates(ctx, [doc.id]))).get(doc.id)) : repaired;
  if (live === stored) return { live, repaired: false, mended: false, date: null };
  const page = renderLiveHtml(repaired);
  const mended = repaired !== stored && page !== renderLiveHtml(stored);
  const isOther = live !== repaired && renderLiveHtml(live) !== page;
  const now = live.state.fields[EFFECTIVE_DATE_KEY];
  const date = isOther ? { was: was!.value, now: now!.value, says: now!.source === "batch" ? TYPED_FOR_IT : ((now!.sourceNote ?? "") as EffectiveDateSaid["says"]) } : null;
  return { live, repaired: mended || date !== null, mended, date };
}
