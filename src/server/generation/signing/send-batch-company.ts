import { defaultEnvelopeTitle } from "@/app/(staff)/documents/esigning/new/_lib/default-title";
import { defaultWording } from "@/app/(staff)/documents/esigning/new/_lib/default-wording";
import { deliveryInput } from "@/app/(staff)/documents/esigning/new/_lib/delivery-inputs";
import { initialWizardState } from "@/app/(staff)/documents/esigning/new/_lib/initial-wizard-state";
import type { WizardState } from "@/app/(staff)/documents/esigning/new/_lib/wizard-types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { wordToDecide } from "@/lib/esigning/word-to-decide";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { sealDifferences } from "@/lib/seal/seal-differences";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { effectiveEnvelopeStatus } from "@/server/esigning/effective-envelope-status";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { personUserId } from "@/server/esigning/person-user-id";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { updateEnvelopeDraft } from "@/server/esigning/update-envelope-draft";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { withSendGuard } from "@/server/esigning/with-send-guard";
import { assertCanFinalise } from "../assert-can-finalise";
import { finaliseGeneratedDocument } from "../finalise-generated-document";
import { loadLiveDocument } from "../load-live-document";
import { readDocumentAnchors } from "../read-document-anchors";
import { assertFileOpens } from "./assert-file-opens";
import { assertNothingBlank } from "./assert-nothing-blank";
import { assertSignerEmails } from "./assert-signer-emails";
import { assertOwnBatch } from "./assert-own-batch";
import { batchEnvelopeId } from "./batch-envelope-id";
import { batchFilesSeen } from "./batch-files-seen";
import { envelopeLeftByBatch } from "./envelope-left-by-batch";
import { envelopeState } from "./envelope-state";
import { fillBatchEnvelope } from "./fill-batch-envelope";
import { loadBatchCompany } from "./load-batch-company";
import { notEmailedSigners } from "./not-emailed-signers";
import { openableEmails } from "./openable-emails";
import { planSigners } from "./plan-signers";
import type { SetupSigners } from "./read-setup-signers";
import { requireSendRights } from "./require-send-rights";
import { sealCompany } from "./seal/seal-company";
import { sendBatchSchema } from "./send-batch-schema";
import { SendStop } from "./send-stop";
import { shownSigners } from "./shown-signers";

const CLOSED = { VOIDED: "voided", DECLINED: "declined", EXPIRED: "expired" } as const;

export interface SentCompany {
  envelopeId: string;
  // sent: it went out now. already: it had gone out before, by this page or a copy of it. voided, declined, expired: it had, and is over. draft: it waits in e-signing. changed:
  // something is not as the page showed it, so it is shown first. elsewhere: somebody changed the envelope in e-signing, so it is finished there.
  status: "sent" | "already" | "draft" | "changed" | "elsewhere" | (typeof CLOSED)[keyof typeof CLOSED];
  // The signers whose email did not go out, may not have, or stayed here because email is not set up. They have a link either way.
  notMailed: string[];
  // The signers no email is recorded for: an earlier send was cut off after the envelope went out.
  notRecorded: string[];
  mailOff: boolean;
  // The documents to look at, as they are now, and what is different in each, in words.
  changed: { id: string; title: string; revision: number; what: string[] }[];
  // When something changed: what is different in who signs, everything as it is now, and its seal, which the page may send once it has shown it.
  now: ({ what: string[]; seal: CompanySeal } & Pick<SetupSigners, "signers" | "documents">) | null;
}

// Hands one company's documents of a batch to e-signing, with its own functions: each document is finalised, and one envelope takes them all, with the signers and
// places the documents themselves name, and goes out. Only what the page showed goes out (docs/INVARIANTS.md): the seal the page has is compared with one made anew from what is
// stored, before anything is finalised, and each document is finalised only at the revision and under the name that seal was made from. The envelope's id follows from the batch and
// the company, so pressing again goes on where it stopped, and an envelope that is out is never sent a second time.
export async function sendBatchCompany(ctx: Ctx, input: unknown): Promise<SentCompany> {
  const args = parseOrThrow(sendBatchSchema, input);
  personUserId(ctx, "send envelopes");
  await requireSendRights(ctx);
  await assertOwnBatch(ctx, args.batchId);
  const envelopeId = batchEnvelopeId(ctx, args.batchId, args.companyId);
  const result = (status: SentCompany["status"], more: Partial<SentCompany> = {}): SentCompany => ({ envelopeId, status, notMailed: [], notRecorded: [], mailOff: false, changed: [], now: null, ...more });
  return withSendGuard(envelopeId, async () => {
    const db = getScopedDb(ctx);
    const known = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { title: true, status: true, deletedAt: true, expiresAt: true } });
    if (known?.deletedAt) throw new SendStop("discarded", "The envelope made for these documents was discarded. Send them from Generated documents instead.");
    if (known && known.status !== "DRAFT") {
      const status = effectiveEnvelopeStatus(known, new Date());
      return Object.hasOwn(CLOSED, status) ? result(CLOSED[status as keyof typeof CLOSED]) : result("already", await notEmailedSigners(ctx, envelopeId));
    }
    const { companyName, documents } = await loadBatchCompany(ctx, args.batchId, args.companyId, Object.keys(args.seal.documents));
    const left = envelopeLeftByBatch(ctx, envelopeId);
    if (known && !(await left.untouched())) return result("elsewhere");

    assertNothingBlank(documents);
    // Read from the files that were made, not from what the page says.
    const wordIds = documents.filter((one) => isOakDocTemplate(one.contentJson)).map(({ id }) => id);
    const plan = await planSigners(ctx, { companyId: args.companyId, documents: documents.map((one) => ({ id: one.id, name: one.title, marks: readDocumentAnchors(one), html: one.content, word: wordIds.includes(one.id) })) });
    const emailOf = new Map(args.signers.map(({ key, email }) => [key, email]));
    const checked = plan.signers.map((signer) => ({ ...signer, email: emailOf.get(signer.key) ?? "" }));
    if (args.send) {
      const undecided = documents.find(({ id }) => wordIds.includes(id) && !args.onlyToRead.includes(id));
      if (undecided) throw new SendStop("word", wordToDecide(undecided.title), [undecided.id]);
      if (plan.problems.length > 0) throw new SendStop("places", plan.problems.join(" "), documents.map(({ id }) => id));
      const seal = sealCompany(documents, plan.signers, await hasPermission(ctx, "contacts", "read"));
      const changed = documents.map(({ id, title, revision }) => ({ id, title, revision, what: sealDifferences(args.seal.documents[id] ?? {}, seal.documents[id]!) })).filter(({ what }) => what.length > 0);
      const what = sealDifferences(args.seal.signers, seal.signers);
      if (changed.length > 0 || what.length > 0) return result("changed", { changed, now: { what, seal, signers: shownSigners(plan.signers), documents: plan.documents } });
      await SendStop.of("emails", [], () => assertSignerEmails(checked));
    }
    const signers = args.send ? checked : openableEmails(checked);

    // Finalised only to go for signing: the signed copies are filed when all have signed. None is before all can be.
    const drafts = documents.filter(({ status }) => status === "DRAFT");
    for (const { id } of drafts) await SendStop.of("unfinished", [id], async () => assertCanFinalise(ctx, await loadLiveDocument(ctx, id)));
    for (const one of documents) await assertFileOpens(ctx, one);
    for (const { id, revision, title } of drafts) await finaliseGeneratedDocument(ctx, { documentId: id }, { queueSharePointFiling: false, seen: { revision, title } });
    const names = documents.map(({ title }) => title);
    const title = defaultEnvelopeTitle(names).slice(0, 200);
    if (!known) await createEnvelopeDraft(ctx, { title, companyId: args.companyId }, { id: envelopeId });
    let state = "";
    try {
      // Signers and reminders read this name too: one of an earlier press follows the documents.
      if (known && known.title !== title) await updateEnvelopeDraft(ctx, { envelopeId, title });
      const { delivery } = initialWizardState(null, null);
      const wording = defaultWording({ documents: names.map((name) => ({ name })) as WizardState["documents"], companyName });
      await setEnvelopeDelivery(ctx, {
        envelopeId,
        ...deliveryInput({ ...delivery, method: "email", subject: wording.subject.slice(0, 200), message: args.message, remindersOn: args.remindEvery !== null, everyDays: args.remindEvery ?? delivery.everyDays }),
      });
      await fillBatchEnvelope(ctx, envelopeId, plan.documents.map(({ id, toRead }, at) => ({ id, title: names[at]!, toRead: toRead || (args.onlyToRead.includes(id) && wordIds.includes(id)) })));
      await setEnvelopeRecipients(ctx, {
        envelopeId,
        signingOrder: args.inTurn ? "SEQUENTIAL" : "PARALLEL",
        recipients: [
          ...signers.map(({ name, email, role, address, contactId, officerId }) => ({ name, email: email || null, role, address: address || null, contactId, officerId, type: "SIGNER" as const, group: null, order: null, requiresAccessCode: false, documentIds: [] })),
          // The list replaces every recipient, so the CC copies the draft started with are passed on.
          ...(await loadDraftCc(ctx, envelopeId)),
        ],
      });
    } finally {
      state = await left.keep();
    }
    if (!args.send) return result("draft");

    const open = await listUnassignedBlocks(ctx, envelopeId);
    if (open.length > 0) throw new SendStop("places", "Nobody signs at " + open[0]!.who + " in " + open[0]!.fileName + " yet. Open it in e-signing and choose who does.");
    const check = await validateEnvelopeForSend(ctx, { envelopeId });
    if (!check.ok) throw new ValidationError(check.problems.map(({ message }) => message).join(" "));
    const sent = await sendEnvelope(ctx, { envelopeId, seen: await batchFilesSeen(ctx, envelopeId, documents) }, {
      lastLook: async (tx) => {
        if ((await envelopeState(tx, envelopeId)) !== state) throw new ConflictError("This envelope was changed in e-signing just now, so it was not sent. Finish it there.");
      },
    });
    const nameOf = (id: string) => sent.links.find((link) => link.recipientId === id)?.name ?? "A signer";
    return result("sent", { notMailed: [...[...sent.emailFailed, ...sent.emailMaybeSent].map(nameOf), ...(sent.emailOff ?? [])], mailOff: (sent.emailOff ?? []).length > 0 });
  });
}
