import type { GeneratedDocument } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { repairOldLive } from "@/lib/templates/old-conversion/repair-old-live";
import { repairConverted } from "@/server/templates/convert-word/repair-converted";
import { readStoredLive } from "./read-stored-live";

// A stored document as it opens, null without live fields. A draft made from an old conversion has its dates and resolutions as they should be: whoever shows, saves or finalises a draft reads it here, so that
// all of them mean the same text. repaired: it prints otherwise than it was printed last, which nobody has seen before it is opened. Nothing is written, and what is finalised is given as it is.
export async function readDraftLive(ctx: Ctx, doc: Pick<GeneratedDocument, "status" | "templateId" | "contentJson" | "liveState">): Promise<{ live: LiveDocument | null; repaired: boolean }> {
  const stored = readStoredLive(doc);
  if (!stored || doc.status !== "DRAFT") return { live: stored, repaired: false };
  const live = await repairConverted(getScopedDb(ctx), doc.templateId, stored, repairOldLive);
  return { live, repaired: live !== stored && renderLiveHtml(live) !== renderLiveHtml(stored) };
}
