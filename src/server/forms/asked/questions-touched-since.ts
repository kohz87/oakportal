import type { FormField } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isBlankAnswer } from "@/server/forms/is-blank-answer";

// The questions of a form changed after a moment, by their own change time or that of the list they are linked to. That time also moves when
// questions are reordered or a rule changes, so this only says "maybe reworded". A question added later that has no answer does not count.
export async function questionsTouchedSince(ctx: Ctx, input: { questions: readonly FormField[]; since: Date; answers: Record<string, unknown> }): Promise<FormField[]> {
  const { questions, since } = input;
  const presetIds = [...new Set(questions.flatMap((field) => (field.optionPresetId ? [field.optionPresetId] : [])))];
  const changedLists = presetIds.length === 0 ? [] : await getScopedDb(ctx).formOptionPreset.findMany({ where: { id: { in: presetIds }, updatedAt: { gt: since } }, select: { id: true } });
  const lists = new Set(changedLists.map((list) => list.id));
  return questions.filter(
    (field) => (field.updatedAt > since || (field.optionPresetId !== null && lists.has(field.optionPresetId))) && (field.createdAt <= since || !isBlankAnswer(input.answers[field.key])),
  );
}
