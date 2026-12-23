import { defaultEnvelopeTitle } from "@/app/(staff)/documents/esigning/new/_lib/default-title";
import { defaultWording } from "@/app/(staff)/documents/esigning/new/_lib/default-wording";
import { deliveryInput } from "@/app/(staff)/documents/esigning/new/_lib/delivery-inputs";
import { initialWizardState } from "@/app/(staff)/documents/esigning/new/_lib/initial-wizard-state";
import type { WizardState } from "@/app/(staff)/documents/esigning/new/_lib/wizard-types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { wordToDecide } from "@/lib/esigning/word-to-decide";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { personUserId } from "@/server/esigning/person-user-id";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { withSendGuard } from "@/server/esigning/with-send-guard";
import { assertCanFinalise } from "../assert-can-finalise";
import { finaliseGeneratedDocument } from "../finalise-generated-document";
import { loadLiveDocument } from "../load-live-document";
import { readDocumentAnchors } from "../read-document-anchors";
import { assertNothingBlank } from "./assert-nothing-blank";
import { assertSignerEmails } from "./assert-signer-emails";
import { batchEnvelopeId } from "./batch-envelope-id";
import { batchFilesSeen } from "./batch-files-seen";
import { changedDrafts } from "./changed-drafts";
import { envelopeLeftByBatch } from "./envelope-left-by-batch";
import { envelopeState } from "./envelope-state";
import { loadBatchCompany } from "./load-batch-company";
import { notEmailedSigners } from "./not-emailed-signers";
import { openableEmails } from "./openable-emails";
import { planSigners } from "./plan-signers";
import { SEND_RIGHTS } from "./send-rights";
import { sendBatchSchema } from "./send-batch-schema";

export interface SentCompany {
  envelopeId: string;
  // sent: it went out now. already: it had gone out before, by this page or a copy of it. draft: it waits in e-signing. changed: a document is not as the page showed
  // it, so it is shown first. elsewhere: somebody changed the envelope in e-signing, so it is finished there.
  status: "sent" | "already" | "draft" | "changed" | "elsewhere";
  // The signers whose email did not go out, may not have, or stayed here because email is not set up. They have a link either way.
  notMailed: string[];
  // The signers no email is recorded for: an earlier send was cut off after the envelope went out.
  notRecorded: string[];
  mailOff: boolean;
  // The documents to look at, as they are now.
  changed: { id: string; title: string; revision: number }[];
}

// Hands one company's documents of a batch to e-signing, with its own functions: each document is finalised, and one envelope takes them all, with the signers and
// places the documents themselves name, and goes out. Only what the page showed last goes out (docs/INVARIANTS.md): a draft or an envelope somebody changed since stops
// it, before anything is finalised. The envelope's id follows from the batch and the company, so pressing again goes on where it stopped, and an envelope that is out is
// never sent a second time.
export async function sendBatchCompany(ctx: Ctx, input: unknown): Promise<SentCompany> {
  const args = parseOrThrow(sendBatchSchema, input);
  personUserId(ctx, "send envelopes");
  for (const [module, action] of SEND_RIGHTS) await requirePermission(ctx, module, action);
  const envelopeId = batchEnvelopeId(ctx, args.batchId, args.companyId);
  const result = (status: SentCompany["status"], more: Partial<SentCompany> = {}): SentCompany => ({ envelopeId, status, notMailed: [], notRecorded: [], mailOff: false, changed: [], ...more });
  return withSendGuard(envelopeId, async () => {
    const db = getScopedDb(ctx);
    const { companyName, documents } = await loadBatchCompany(ctx, args.batchId, args.companyId);
    const known = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { status: true, deletedAt: true } });
    if (known?.deletedAt) throw new ConflictError("The envelope made for these documents was discarded. Send them from Generated documents instead.");
    if (known && known.status !== "DRAFT") return result("already", await notEmailedSigners(ctx, envelopeId));
    const left = envelopeLeftByBatch(ctx, envelopeId);
    if (known && !(await left.untouched())) return result("elsewhere");
    const changed = args.send ? changedDrafts(documents, args.drafts) : [];
    if (changed.length > 0) return result("changed", { changed });

    assertNothingBlank(documents);
    // Read from the files that were made, not from what the page says.
    const wordIds = documents.filter((one) => isOakDocTemplate(one.contentJson)).map(({ id }) => id);
    const plan = await planSigners(ctx, { companyId: args.companyId, documents: documents.map((one) => ({ id: one.id, name: one.title, marks: readDocumentAnchors(one), word: wordIds.includes(one.id) })) });
    const emailOf = new Map(args.signers.map(({ key, email }) => [key, email]));
    const checked = plan.signers.map((signer) => ({ ...signer, email: emailOf.get(signer.key) ?? "" }));
    if (args.send) {
      const undecided = documents.find(({ id }) => wordIds.includes(id) && !args.onlyToRead.includes(id));
      if (undecided) throw new ConflictError(wordToDecide(undecided.title));
      if (plan.problems.length > 0) throw new ConflictError(plan.problems.join(" "));
      if (emailOf.size !== plan.signers.length || plan.signers.some(({ key }) => !emailOf.has(key))) throw new ConflictError("Other people sign these documents than the page showed. Open them in e-signing and look at the signers.");
      assertSignerEmails(checked);
    }
    const signers = args.send ? checked : openableEmails(checked);

    // Finalised only to go for signing: the signed copies are filed when all have signed. None is before all can be.
    const drafts = documents.filter(({ status }) => status === "DRAFT");
    for (const { id } of drafts) await assertCanFinalise(ctx, await loadLiveDocument(ctx, id));
    for (const { id, revision } of drafts) await finaliseGeneratedDocument(ctx, { documentId: id }, { queueSharePointFiling: false, revision });
    const names = documents.map(({ title }) => title);
    if (!known) await createEnvelopeDraft(ctx, { title: defaultEnvelopeTitle(names).slice(0, 200), companyId: args.companyId }, { id: envelopeId });
    let state = "";
    try {
      const { delivery } = initialWizardState(null, null);
      const wording = defaultWording({ documents: names.map((name) => ({ name })) as WizardState["documents"], companyName });
      await setEnvelopeDelivery(ctx, {
        envelopeId,
        ...deliveryInput({ ...delivery, method: "email", subject: wording.subject.slice(0, 200), message: args.message, remindersOn: args.remindEvery !== null, everyDays: args.remindEvery ?? delivery.everyDays }),
      });
      const added = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { generatedDocumentId: true } });
      for (const { id, toRead } of plan.documents) {
        if (!added.some((row) => row.generatedDocumentId === id)) await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: id }, toRead: toRead || (args.onlyToRead.includes(id) && wordIds.includes(id)) });
      }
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
    if (open.length > 0) throw new ConflictError("Nobody signs at " + open[0]!.who + " in " + open[0]!.fileName + " yet. Open it in e-signing and choose who does.");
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
