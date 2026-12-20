import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { asAnswerRecord } from "./as-answer-record";
import { readSeenKeys } from "./read-seen-keys";

export interface LoadedDraft {
  draftId: string;
  /** When the saved link stops working. */
  expiresAt: Date;
  // ID-number answers here are { masked, encrypted } and are never shown to a page.
  answers: Record<string, unknown>;
  /** Made only to carry answers from page to page (Continue or Back), never saved by the person. */
  carryOnly: boolean;
  /** The questions pages have already shown, or null for a draft that was not made page by page (every question counts as shown). */
  seenKeys: string[] | null;
  /** The personal link the draft was started from, or null. */
  contactLinkId: string | null;
}

// A live (unexpired) draft of this form, or null.
export async function loadFormDraft(ctx: Ctx, draftId: string, formId: string): Promise<LoadedDraft | null> {
  const row = await getScopedDb(ctx).formDraft.findFirst({
    where: { id: draftId, formId, expiresAt: { gt: new Date() } },
    select: { id: true, answers: true, metadata: true, contactLinkId: true, expiresAt: true },
  });
  if (!row) return null;
  return { draftId: row.id, expiresAt: row.expiresAt, answers: asAnswerRecord(row.answers), carryOnly: asJsonRecord(row.metadata)["carryOnly"] === true, seenKeys: readSeenKeys(row.metadata), contactLinkId: row.contactLinkId };
}
