import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { holdsOpenSignLine } from "@/lib/templates/signatures/holds-open-sign-line";
import { findAgreementId } from "@/server/generation/agreement/find-agreement-id";
import { loadPrintedScopes } from "@/server/generation/agreement/load-printed-scopes";

// One line for each document whose agreement has a line to sign in a scope of work. An agreement keeps a scope as plain text, so no signature field finds that line, and the other blocks of
// the letter do not show that one is missing. Setup refuses such a scope now (scope-signature-problem.ts); one from before, or from Oakcloud, prints as it was agreed. It does not stop the send.
export async function findScopeLineWarnings(ctx: Ctx, envelopeId: string): Promise<string[]> {
  const db = getScopedDb(ctx);
  const documents = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId, generatedDocumentId: { not: null } }, select: { fileName: true, generatedDocumentId: true }, orderBy: { sortOrder: "asc" } });
  const warnings: string[] = [];
  for (const { fileName, generatedDocumentId } of documents) {
    const letter = await db.generatedDocument.findFirst({ where: { id: generatedDocumentId! }, select: { id: true, content: true, contentJson: true } });
    // What a Word file prints is not known here.
    if (!letter || !(isOakDocTemplate(letter.contentJson) || holdsOpenSignLine(letter.content))) continue;
    const agreementId = await findAgreementId(ctx, { documentId: letter.id }).catch(() => null);
    if (!agreementId) continue;
    const items = await db.serviceAgreementItem.findMany({ where: { agreementId }, select: { id: true, variantNameSnapshot: true, sowPartialId: true, partialVersion: true, partialContentSnapshot: true, createdAt: true }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }] });
    const printed = await loadPrintedScopes(ctx, items);
    const names = [...new Set(items.filter((item) => holdsOpenSignLine(printed(item.id))).map((item) => item.variantNameSnapshot))];
    if (names.length > 0) warnings.push(fileName + " has a line to sign or fill in inside the scope of work of " + names.join(", ") + ", with no signature field. Put one there on the Place fields step if somebody has to sign it.");
  }
  return warnings;
}
