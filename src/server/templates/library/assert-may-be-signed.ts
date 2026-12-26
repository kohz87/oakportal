import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";
import { scopeSignatureProblem } from "@/lib/templates/library/scope-signature-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Refuses a signature block in the wording of a scope of work, by its kind or because a service uses the section. Hold the section's lock (lockPartial): a service that takes it at the same
// moment waits for it (assertMayBeScope). id: null for a new section. say makes the refusal of another one.
export async function assertMayBeSigned(tx: Pick<ScopedTx, "serviceVariant">, { id, category, doc }: { id: string | null; category: string; doc: TiptapNode }, say = (problem: string) => problem): Promise<void> {
  const isUsed = id !== null && (await tx.serviceVariant.count({ where: { sowPartialId: id, deletedAt: null } })) > 0;
  const problem = scopeSignatureProblem(doc, { category, isUsed });
  if (problem) throw new ValidationError(say(problem));
}
