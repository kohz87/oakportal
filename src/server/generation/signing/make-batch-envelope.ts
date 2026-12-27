import { z } from "zod";
import { defaultEnvelopeTitle } from "@/app/(staff)/documents/esigning/new/_lib/default-title";
import { defaultWording } from "@/app/(staff)/documents/esigning/new/_lib/default-wording";
import { deliveryInput } from "@/app/(staff)/documents/esigning/new/_lib/delivery-inputs";
import { initialWizardState } from "@/app/(staff)/documents/esigning/new/_lib/initial-wizard-state";
import type { WizardState } from "@/app/(staff)/documents/esigning/new/_lib/wizard-types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { recordsOfKeys } from "@/lib/live-doc/people/records-of-keys";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { documentSealSchema } from "@/lib/seal/document-seal-schema";
import { sealDifferences } from "@/lib/seal/seal-differences";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { personUserId } from "@/server/esigning/person-user-id";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { envelopeStatusLabel } from "@/server/esigning/envelope-status-label";
import { suggestSignatureFields } from "@/server/esigning/suggest-signature-fields";
import { updateEnvelopeDraft } from "@/server/esigning/update-envelope-draft";
import { withSendGuard } from "@/server/esigning/with-send-guard";
import { assertCanFinalise } from "../assert-can-finalise";
import { loadLiveDocument } from "../load-live-document";
import { readStoredLive } from "../live/read-stored-live";
import { readDocumentAnchors } from "../read-document-anchors";
import { assertAgreementsStand } from "./assert-agreements-stand";
import { assertInNoOtherEnvelope } from "./assert-in-no-other-envelope";
import { assertFileOpens } from "./assert-file-opens";
import { assertNothingBlank } from "./assert-nothing-blank";
import { assertOwnBatch } from "./assert-own-batch";
import { assertRoomForSigners } from "./assert-room-for-signers";
import { assertSignersStand } from "./assert-signers-stand";
import { batchEnvelopeId } from "./batch-envelope-id";
import { currentBatchEnvelope } from "./current-batch-envelope";
import { envelopeLeftByBatch } from "./envelope-left-by-batch";
import { EnvelopeStop } from "./envelope-stop";
import { fillBatchEnvelope } from "./fill-batch-envelope";
import { finaliseDrafts } from "./finalise-drafts";
import { listPickedPeople } from "./list-picked-people";
import { loadBatchCompany } from "./load-batch-company";
import { openableEmails } from "./openable-emails";
import { planSigners } from "./plan-signers";
import { requireSendRights } from "./require-send-rights";
import { typedPeople } from "./typed-people";
import { changedSinceMade } from "./seal/changed-since-made";
import { sealCompany } from "./seal/seal-company";

const id = z.string().trim().min(1).max(64);
const inputSchema = z.object({
  batchId: id,
  companyId: id,
  // The documents of the company to take, as the page knows them.
  documentIds: z.array(id).min(1).max(100),
  // And those the person left out. One in neither list is refused.
  leftOut: z.array(id).max(100).default([]),
  // What the page showed of the documents, by their ids, and of who signs. A document that is not in here was not shown as it will be: nobody opened it, or it had a blank.
  // signers: null when that was so for any of them.
  seal: z.object({ documents: z.record(id, documentSealSchema), signers: documentSealSchema.nullable() }),
  // The names the page lists them under, by their ids.
  names: z.record(id, z.string().max(300)).default({}),
});

export interface MadeEnvelope {
  envelopeId: string;
  // ready: it is there, to open in e-signing. changed: something is not as the page showed it, so that is said first and nothing was made.
  status: "ready" | "changed";
  // Something to know of an envelope that is there; empty when there is nothing.
  notice: string;
  // What is different, in words: the documents, and who signs. seal: everything as it is now, which the page gives when the person takes it so.
  // unseen: the page had not shown it, so it is only said to be changed since it was made.
  changed: { id: string; title: string; what: string[]; unseen?: boolean }[];
  signersChanged: string[];
  seal: CompanySeal | null;
}

// Makes the draft envelope of one company's documents of a batch in e-signing, with e-signing's own functions: every document is finalised (it takes no other) and put in, with the
// signers the documents name and their places. It never sends: that is done in e-signing, by a person. What the page showed is what goes in (docs/INVARIANTS.md): its seal is
// compared with one made anew from what is stored, before anything is finalised; of a document without one, what somebody else changed since it was made is said. Each document is
// finalised only at the revision and under the name that seal was made from. The envelope's id follows from the batch, the company and what was left out, so pressing again finds it, or goes on where it stopped; once it is closed, a new one is made.
export async function makeBatchEnvelope(ctx: Ctx, input: unknown): Promise<MadeEnvelope> {
  const args = parseOrThrow(inputSchema, input);
  personUserId(ctx, "make envelopes");
  await requireSendRights(ctx);
  await assertOwnBatch(ctx, args.batchId);
  if (args.leftOut.some((one) => args.documentIds.includes(one))) throw new ValidationError("A document is both taken and left out. Reload the page and try again.");
  // One at a time for a company, whichever of its documents are taken.
  return withSendGuard(batchEnvelopeId(ctx, args.batchId, args.companyId), async () => {
    const { envelopeId, known } = await currentBatchEnvelope(ctx, { batchId: args.batchId, companyId: args.companyId, part: args.leftOut.length > 0 ? args.documentIds : [] });
    const ready = (notice = ""): MadeEnvelope => ({ envelopeId, status: "ready", notice, changed: [], signersChanged: [], seal: null });
    const left = envelopeLeftByBatch(getScopedDb(ctx), envelopeId, args.documentIds);
    if (known && known.status !== "DRAFT") return ready("This envelope is not a draft any more. Its status is: " + envelopeStatusLabel(known.status) + ".");
    if (known && (await left.finished())) return ready();
    if (known && !(await left.untouched())) return ready("This envelope is not complete yet. Check in e-signing that every document is in it.");

    const { companyName, documents } = await loadBatchCompany(ctx, args.batchId, args.companyId, args.documentIds, args.leftOut);
    await assertInNoOtherEnvelope(ctx, documents, envelopeId);
    assertNothingBlank(documents);
    await assertAgreementsStand(ctx, documents);
    for (const one of documents) await EnvelopeStop.of("unfinished", [one.id], () => assertSignersStand(ctx, { ...one, companyId: args.companyId }));
    // Read from the files that were made, not from what the page says.
    const plan = await planSigners(ctx, {
      companyId: args.companyId,
      documents: await Promise.all(
        documents.map(async (one) => {
          const marks = readDocumentAnchors(one);
          const text = readStoredLive(one);
          return { id: one.id, marks, typed: text ? typedPeople(text.state) : undefined, records: text ? recordsOfKeys(text.state) : undefined, html: one.content, word: isOakDocTemplate(one.contentJson), picked: marks.length > 0 ? [] : await listPickedPeople(ctx, args.companyId, one) };
        }),
      ),
    });
    await assertRoomForSigners(ctx, plan.signers.length, known ? envelopeId : null);
    const seal = sealCompany(documents, plan.signers, await hasPermission(ctx, "contacts", "read"));
    const changed = documents.flatMap((one) => {
      const { id, title } = one;
      const shown = args.seal.documents[id];
      const what = shown ? sealDifferences(shown, seal.documents[id]!) : changedSinceMade(one, args.names[id]);
      return what.length > 0 ? [{ id, title, what, ...(shown ? {} : { unseen: true }) }] : [];
    });
    const signersChanged = args.seal.signers === null ? [] : sealDifferences(args.seal.signers, seal.signers);
    if (changed.length > 0 || signersChanged.length > 0) return { envelopeId, status: "changed", notice: "", changed, signersChanged, seal };

    // None is finalised before all can be.
    const drafts = documents.filter(({ status }) => status === "DRAFT");
    for (const one of drafts) await EnvelopeStop.of("unfinished", [one.id], async () => assertCanFinalise(ctx, await loadLiveDocument(ctx, one.id)));
    for (const one of documents) await assertFileOpens(ctx, one);
    await finaliseDrafts(ctx, documents);
    const names = documents.map(({ title }) => title);
    const title = defaultEnvelopeTitle(names).slice(0, 200);
    try {
      if (!known) await createEnvelopeDraft(ctx, { title, companyId: args.companyId }, { id: envelopeId });
      else if (known.title !== title) await updateEnvelopeDraft(ctx, { envelopeId, title });
      await left.keep();
      const { delivery } = initialWizardState(null, null);
      const wording = defaultWording({ documents: names.map((name) => ({ name })) as WizardState["documents"], companyName });
      await setEnvelopeDelivery(ctx, { envelopeId, ...deliveryInput({ ...delivery, method: "email", subject: wording.subject.slice(0, 200), message: wording.message }) });
      await left.keep();
      await fillBatchEnvelope(ctx, envelopeId, plan.documents.map(({ id: documentId, toRead }, at) => ({ id: documentId, title: names[at]!, toRead })), left.keep);
      await setEnvelopeRecipients(ctx, {
        envelopeId,
        signingOrder: "PARALLEL",
        recipients: [
          ...openableEmails(plan.signers).map(({ name, email, role, address, contactId, officerId }) => ({ name, email: email || null, role, address: address || null, contactId, officerId, type: "SIGNER" as const, group: null, order: null, requiresAccessCode: false, documentIds: [] })),
          // The list replaces every recipient, so the CC copies the draft started with are passed on.
          ...(await loadDraftCc(ctx, envelopeId)),
        ],
      }, plan.signers.map(({ keys }) => keys));
      // The boxes are on the signature blocks by now. A document without one gets them as "Auto-place signature block" does it; when that fails, e-signing opens where the places are still to give.
      if (plan.signers.length > 0 && plan.documents.some(({ toPlace }) => toPlace)) {
        await suggestSignatureFields(ctx, { envelopeId }).catch((err: unknown) => logUnexpectedError("auto-place of a batch envelope", err));
      }
      const db = getScopedDb(ctx).esigningDocumentFieldDefinition;
      const boxes = await db.count({ where: { envelopeId } });
      await left.complete({ placesWaiting: boxes === 0, placesSuggested: (await db.count({ where: { envelopeId, anchorKey: null } })) > 0 });
    } catch (err) {
      // A step that failed may have written something: that is not somebody's change either.
      await left.keep().catch(() => undefined);
      throw err;
    }
    return ready();
  });
}
