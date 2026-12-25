import type { FormField, Prisma } from "@/generated/prisma/client";
import type { getScopedDb } from "@/lib/db/scoped";
import { questionChangedError } from "./question-changed-error";

type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];

// Writes a question only when nobody saved it since the caller read it: the row's updatedAt is part of the condition, so of two saves at the
// same moment the second is refused. The new updatedAt is always later than the one read.
export async function updateUnchangedQuestion(tx: ScopedTx, field: FormField, data: Prisma.FormFieldUncheckedUpdateManyInput): Promise<FormField> {
  const updatedAt = new Date(Math.max(Date.now(), field.updatedAt.getTime() + 1));
  const written = await tx.formField.updateMany({ where: { id: field.id, updatedAt: field.updatedAt }, data: { ...data, updatedAt } });
  if (written.count !== 1) throw questionChangedError();
  return tx.formField.findUniqueOrThrow({ where: { id: field.id } });
}
