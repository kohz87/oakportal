import { z } from "zod";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { missingFieldName } from "@/lib/templates/fields/missing-field-name";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { letterScopeProblem } from "@/server/generation/agreement/letter-scope-problem";
import { loadLiveDocument } from "@/server/generation/load-live-document";
import { assertSignersStand } from "@/server/generation/signing/assert-signers-stand";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { viewProblems } from "./agreement-problems";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { generateEngagementLetter } from "./generate-engagement-letter";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";
import { loadAgreement } from "./load-agreement";
import { planLetterSigners } from "./plan-letter-signers";
import { agreementRefSchema } from "./schemas";

// withoutJoined: who joined the company since the letter was made and is left out of it on purpose, by the names the person was shown.
const sendSchema = agreementRefSchema.extend({ withoutJoined: z.array(z.string().max(20_000)).max(500).default([]) });

// Prepares the signing envelope for an agreement: re-renders and finalises the letter, then creates a draft envelope
// with the letter and whoever signs in it pre-filled (plan-letter-signers.ts). The envelope is not sent; the e-signing wizard does
// that. The new envelope's id is stored on the agreement: only that envelope can activate it. Returns the existing
// envelope when one is already out (idempotent). Needs a signed-in person.
export async function sendAgreementForSigning(ctx: Ctx, input: unknown): Promise<{ envelopeId: string }> {
  const data = parseOrThrow(sendSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Only a signed-in person can send an agreement for signing.");
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "billing", "update");
  const view = await loadAgreement(ctx, data.agreementId);
  assertAgreementDraft(view);
  const scoped = getScopedDb(ctx);
  const storeSigningEnvelope = (envelopeId: string) =>
    scoped.$transaction((tx) => tx.serviceAgreement.update({ where: { id: view.id }, data: { signingEnvelopeId: envelopeId } }));
  const live = await scoped.esigningEnvelopeDocument.findFirst({
    where: {
      generatedDocumentId: view.generatedDocumentId,
      envelope: liveAgreementEnvelopeWhere(),
    },
    select: { envelopeId: true },
  });
  if (live) {
    // An envelope made by an earlier, half-finished send: link it, so its completion can activate the agreement.
    await storeSigningEnvelope(live.envelopeId);
    return { envelopeId: live.envelopeId };
  }

  const problems = viewProblems(view);
  if (problems.length > 0) {
    throw new ValidationError("Finish the agreement before sending it for signing.", { agreement: problems });
  }
  if (view.documentStatus === "DRAFT") {
    const rendered = await generateEngagementLetter(ctx, { agreementId: view.id });
    if (rendered.status === "FAILED" || rendered.missing.length > 0) {
      throw new ValidationError((rendered.people ? rendered.people + " " : "") + "The engagement letter still has blanks. Open the letter and fill them in, then send it again.", {
        agreement: rendered.missing.map((key) => "Missing letter detail: " + missingFieldName(key, rendered.names)),
      });
    }
    // Nobody sends it without having been told who came or went. The letter is saved without whoever left, so sending again goes on; who joined is
    // asked about until they are added or left out on purpose.
    const unasked = rendered.joined.filter((name) => !data.withoutJoined.includes(name));
    if (unasked.length > 0) throw new ValidationError(rendered.people, { joined: rendered.joined });
    if (rendered.left.length > 0) throw new ValidationError(rendered.people + " Read the letter, then send it again.");
    // Finalised only to go for signing: its signed copy is filed at completion, so the unsigned letter is not queued for SharePoint.
    await finaliseGeneratedDocument(ctx, { documentId: view.generatedDocumentId }, { queueSharePointFiling: false });
  }
  // Before an envelope is made for it: a letter that was final already is not rendered again, so it may say something else than the agreement now.
  const letter = await loadLiveDocument(ctx, view.generatedDocumentId);
  const problem = await letterScopeProblem(ctx, letter);
  if (problem) throw new ConflictError(problem);
  await assertSignersStand(ctx, letter);
  const signers = await planLetterSigners(ctx, view, letter);
  if (signers.length === 0) throw new ValidationError("Nobody signs this letter. Open it, choose who signs for the client, then send it again.");
  const { envelopeId } = await createEnvelopeDraft(ctx, {
    title: "Services agreement - " + view.primaryCompanyName,
    companyId: view.primaryCompanyId,
  });
  // Stored at once: if a later step fails, the envelope that now holds the letter is still the one that activates it.
  await storeSigningEnvelope(envelopeId);
  const { envelopeDocumentId } = await addEnvelopeDocument(ctx, {
    envelopeId,
    source: { kind: "GENERATED", generatedDocumentId: view.generatedDocumentId },
    visibility: "EVERYONE",
  });
  await setEnvelopeRecipients(ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [
      ...signers.map((signer) => ({
        name: signer.name,
        email: signer.email,
        role: signer.role,
        address: null,
        contactId: signer.contactId,
        officerId: signer.officerId,
        type: "SIGNER" as const,
        group: null,
        order: null,
        requiresAccessCode: false,
        documentIds: [envelopeDocumentId],
      })),
      // The list replaces every recipient, so the CC copies the draft started with are passed on.
      ...(await loadDraftCc(ctx, envelopeId)),
    ],
  }, signers.map(({ keys }) => keys));
  return { envelopeId };
}
