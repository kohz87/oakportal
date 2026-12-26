import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { PDF_UNAVAILABLE_NOTE } from "@/lib/templates/word-template-notes";
import { letterScopeProblem } from "./agreement/letter-scope-problem";
import { assertNoDeadRefs } from "./assert-no-dead-refs";
import { assertNoMissingPlaceholders } from "./assert-no-missing-placeholders";
import { assertIdsInFull } from "./live/assert-ids-in-full";
import { missingNoticeProblem } from "./missing-notice-problem";
import type { loadLiveDocument } from "./load-live-document";

// Everything a document needs before it is finalised; gives its PDF. Of several that go together all are asked first, so that none is finalised when another cannot be.
export async function assertCanFinalise(ctx: Ctx, doc: Awaited<ReturnType<typeof loadLiveDocument>>): Promise<{ pdfFileId: string }> {
  if (doc.status !== "DRAFT") throw new ConflictError("Only a draft can be finalised.");
  if (!doc.pdfFileId) {
    throw new ConflictError(isOakDocTemplate(doc.contentJson) ? PDF_UNAVAILABLE_NOTE + ". Finalising needs a PDF." : "Generate the PDF before finalising.");
  }
  await assertNoMissingPlaceholders(ctx, doc);
  const missing = await missingNoticeProblem(getScopedDb(ctx), doc);
  if (missing) throw new ConflictError(missing);
  assertNoDeadRefs(doc);
  const scope = await letterScopeProblem(ctx, doc);
  if (scope) throw new ConflictError(scope);
  await assertIdsInFull(ctx, doc);
  return { pdfFileId: doc.pdfFileId };
}
