import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asAnswerRecord } from "./as-answer-record";

export interface LoadedDraft {
  draftId: string;
  // ID-number answers here are { masked, encrypted } and are never shown to a page.
  answers: Record<string, unknown>;
}

// A live (unexpired) draft of this form, or null.
export async function loadFormDraft(ctx: Ctx, draftId: string, formId: string): Promise<LoadedDraft | null> {
  const row = await getScopedDb(ctx).formDraft.findFirst({
    where: { id: draftId, formId, expiresAt: { gt: new Date() } },
    select: { id: true, answers: true },
  });
  if (!row) return null;
  return { draftId: row.id, answers: asAnswerRecord(row.answers) };
}
