import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { ownsAgreementList } from "@/lib/live-doc/people/owns-agreement-list";
import { formatOfficerRole } from "@/lib/templates/format-officer-role";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { itemPeople } from "@/server/generation/person-answers/item-people";
import type { AgreementEnvelopeView } from "./load-agreement-envelope";
import { namesOfAgreementPeople } from "./names-of-agreement-people";
import { planLetterSigners } from "./plan-letter-signers";
import type { AgreementView } from "./to-agreement-view";

// Who stands on the agreement page: the representatives with their posts in words, and the names of those who sign.
export type AgreementPeople = { representatives: { name: string; role: string }[]; signers: string[] };

const ENDED = ["VOIDED", "DECLINED", "EXPIRED"];
const LIST = "repeat.authorisedRepresentatives";

// The people of an agreement as they really are: the letter may have representatives and signers of its own. Whoever is in the envelope signs; before there is one, whoever sending would ask (planLetterSigners).
// Where sending would be refused (somebody has left the company, say), those the agreement names, so the page still opens.
export async function loadWhoSignsAgreement(ctx: Ctx, view: Pick<AgreementView, "primaryCompanyId" | "generatedDocumentId" | "representatives" | "signerOfficerIds">, envelope: Pick<AgreementEnvelopeView, "status" | "signers"> | null): Promise<AgreementPeople> {
  const db = getScopedDb(ctx);
  const letter = await db.generatedDocument.findFirst({ where: { id: view.generatedDocumentId }, select: { id: true, content: true, contentJson: true, liveState: true } });
  const live = letter && readStoredLive(letter);
  const item = live && (await db.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: letter.id }, orderBy: { createdAt: "desc" }, select: { configuration: true } }));
  const own = live && ownsAgreementList(live.state, LIST, itemPeople(item?.configuration)) ? live.state.people[LIST] : undefined;
  const representatives = own ? own.map(({ fields }) => ({ name: fields.name?.value ?? "", role: fields.role?.value ?? "" })) : view.representatives.map(({ name, role }) => ({ name, role: role ? formatOfficerRole(role) : "" }));
  const inEnvelope = envelope && !ENDED.includes(envelope.status) ? envelope.signers.map(({ name }) => name) : [];
  if (inEnvelope.length > 0) return { representatives, signers: inEnvelope };
  const agreed = () => namesOfAgreementPeople(ctx, view.signerOfficerIds);
  if (!letter) return { representatives, signers: await agreed() };
  try {
    return { representatives, signers: (await planLetterSigners(ctx, view, letter)).map(({ name }) => name) };
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    return { representatives, signers: await agreed() };
  }
}
