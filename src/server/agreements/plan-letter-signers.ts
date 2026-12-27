import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { linkSignMarks } from "@/lib/pdf/link-sign-marks";
import { recordsOfKeys } from "@/lib/live-doc/people/records-of-keys";
import { ownsAgreementList } from "@/lib/live-doc/people/owns-agreement-list";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { personSignKey } from "@/lib/live-doc/people/person-sign-key";
import { whoSigns } from "@/lib/templates/signatures/who-signs";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { itemPeople } from "@/server/generation/person-answers/item-people";
import { openableEmails } from "@/server/generation/signing/openable-emails";
import { planSigners } from "@/server/generation/signing/plan-signers";
import { typedPeople } from "@/server/generation/signing/typed-people";
import { assertDistinctSignerEmails } from "./assert-distinct-signer-emails";
import { resolveRepresentatives } from "./resolve-representatives";
import type { AgreementView } from "./to-agreement-view";

export type LetterSigner = { name: string; role: string; email: string | null; contactId: string | null; officerId: string | null; keys: string[] };

// Who is asked to sign an agreement's letter: whoever has a place to sign in it (planSigners), in its order, as the batch's envelopes are made. In a letter without such a place, a Word file say, its own signers sign where it has
// them, else the agreement's. The people the letter follows the agreement in must still hold their posts, and give the email the agreement knows.
export async function planLetterSigners(ctx: Ctx, view: Pick<AgreementView, "primaryCompanyId" | "representatives" | "signerOfficerIds">, letter: { id: string; content: string; contentJson: unknown; liveState: unknown }): Promise<LetterSigner[]> {
  const live = readStoredLive(letter);
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: letter.id }, orderBy: { createdAt: "desc" }, select: { configuration: true } });
  const owns = (list: string) => live !== null && ownsAgreementList(live.state, list, itemPeople(item?.configuration));
  const ownSigners = owns("repeat.signers");
  const { signers: agreed } = await resolveRepresentatives(ctx, view.primaryCompanyId, owns("repeat.authorisedRepresentatives") ? [] : view.representatives.map((rep) => rep.id), ownSigners ? [] : view.signerOfficerIds);
  assertDistinctSignerEmails(agreed);
  const marks = linkSignMarks(letter.content).marks.map(({ mark }) => mark);
  const hasPlaces = whoSigns(marks).size > 0;
  if (!hasPlaces && !ownSigners) return agreed.map(({ name, role, email, contactId, officerId }) => ({ name, role: role || "Signer", email, contactId, officerId, keys: [] }));
  const picked = hasPlaces ? [] : (live?.state.people["repeat.signers"] ?? []).map((person) => ({ key: personRecordKey(personSignKey(person)), name: person.fields.name?.value.trim() ?? "" }));
  const { signers } = await planSigners(ctx, { companyId: view.primaryCompanyId, documents: [{ id: letter.id, marks: hasPlaces ? marks : [], picked, typed: live ? typedPeople(live.state) : undefined, records: live ? recordsOfKeys(live.state) : undefined }] });
  const known = signers.map((signer) => ({ ...signer, email: signer.email || agreed.find((one) => (one.officerId !== null && one.officerId === signer.officerId) || (one.contactId !== null && one.contactId === signer.contactId))?.email || "" }));
  return openableEmails(known).map(({ name, role, email, contactId, officerId, keys }) => ({ name, role, email: email || null, contactId, officerId, keys }));
}
