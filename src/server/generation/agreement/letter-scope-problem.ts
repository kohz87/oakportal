import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { printsServices } from "@/lib/templates/agreement/prints-services";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { findWordNotice } from "@/lib/templates/word-section/find-word-notice";
import { scopeTextProblem } from "@/lib/templates/word-section/scope-text-problem";
import { isImportedWordDocument } from "../is-imported-word-document";
import { readStoredLive } from "../live/read-stored-live";
import { loadOakDocAgreement } from "./load-oak-doc-agreement";
import { wordLetterProblem } from "./word-letter-problem";

type Letter = { id: string; title: string; status: string; content: string; contentJson: unknown; liveState: unknown; metadata: unknown; docxFileId: string | null };

const BLANK = 'class="tpl-missing"';

// Why a letter may not be finalised or go out for signing as it stands, or null: it prints one of Oakcloud's notices, code or a blank where a scope of work belongs, or, while its
// agreement is still a draft, other wording than the agreement has now. Each other check looks at the agreement; this one at what the letter itself says.
// agreementId: the agreement it is to be sent for, of a letter that was made for it in Generate documents. Without it, the one whose own letter it is.
export async function letterScopeProblem(ctx: Ctx, letter: Letter, agreementId?: string): Promise<string | null> {
  // What came from Oakcloud as a Word file is as it was sent there.
  if (isImportedWordDocument(letter)) return null;
  const next = agreementId ? " On the agreement's page in Money › Agreements, press Render letter, read that letter, and send it instead." : (letter.status === "FINALIZED" ? " Unlock it, make" : " Make") + " it again from its agreement in Money › Agreements, and read it before it goes out.";
  const noticed = letter.title + " has a note about a Word file where a scope of work belongs." + next;
  // The page of a Word document only stands in for its file, which has the wording.
  if (isOakDocTemplate(letter.contentJson)) {
    const found = await wordLetterProblem(ctx, letter);
    return found === "notice" ? noticed : (found?.problem ?? null);
  }
  if ((letter.contentJson as { documentEngine?: unknown } | null)?.documentEngine === "OAKDOC") return null;
  if (findWordNotice(letter.content) !== null) return noticed;
  const live = readStoredLive(letter);
  if (!live?.state.agreement || !printsServices(live.doc)) return null;
  const { services } = live.state.agreement;
  const broken = services.find(({ html }) => html.includes(BLANK) || (scopeTextProblem(html) !== null && !isBlankHtml(html)));
  if (broken) return letter.title + " has a scope of work for " + broken.name + " that is not complete." + next;
  const own = await getScopedDb(ctx).serviceAgreement.findFirst({ where: agreementId ? { id: agreementId } : { generatedDocumentId: letter.id }, select: { status: true } });
  // What was agreed is never compared again.
  if (own?.status !== "DRAFT") return null;
  const now = (await loadOakDocAgreement(ctx, { documentId: letter.id, chosen: agreementId }, false))?.services ?? [];
  // One that cannot be read now is no reason to doubt what the letter says.
  const other = now.find(({ id, html }) => !html.includes(BLANK) && services.find((one) => one.id === id)?.html !== html) ?? services.find(({ id }) => !now.some((one) => one.id === id));
  return other ? letter.title + " has other wording for the scope of work of " + other.name + " than its agreement." + next : null;
}
