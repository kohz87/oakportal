import { PermissionError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { viewProblems } from "./agreement-problems";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { generateEngagementLetter } from "./generate-engagement-letter";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";
import { loadAgreement } from "./load-agreement";
import { resolveRepresentatives } from "./resolve-representatives";
import { agreementRefSchema } from "./schemas";

// Prepares the signing envelope for an agreement: re-renders and finalises the letter, then creates a draft envelope
// with the letter and the signers (current officers) pre-filled. The envelope is not sent; the e-signing wizard does
// that. The new envelope's id is stored on the agreement: only that envelope can activate it. Returns the existing
// envelope when one is already out (idempotent). Needs a signed-in person.
export async function sendAgreementForSigning(ctx: Ctx, input: unknown): Promise<{ envelopeId: string }> {
  const data = parseOrThrow(agreementRefSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Only a signed-in person can send an agreement for signing.");
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "billing", "update");
  const view = await loadAgreement(ctx, data.agreementId);
  assertAgreementDraft(view);
  const scoped = getScopedDb(ctx);
  const live = await scoped.esigningEnvelopeDocument.findFirst({
    where: {
      generatedDocumentId: view.generatedDocumentId,
      envelope: liveAgreementEnvelopeWhere(),
    },
    select: { envelopeId: true },
  });
  if (live) return { envelopeId: live.envelopeId };

  const problems = viewProblems(view);
  if (problems.length > 0) {
    throw new ValidationError("Finish the agreement before sending it for signing.", { agreement: problems });
  }
  if (view.documentStatus === "DRAFT") {
    const rendered = await generateEngagementLetter(ctx, { agreementId: view.id });
    if (rendered.status === "FAILED" || rendered.missing.length > 0) {
      throw new ValidationError("The engagement letter is missing details. Fix the agreement and try again.", {
        agreement: rendered.missing.map((key) => "Missing letter detail: " + key),
      });
    }
    await finaliseGeneratedDocument(ctx, { documentId: view.generatedDocumentId });
  }
  const people = await resolveRepresentatives(ctx, view.primaryCompanyId, view.representatives.map((rep) => rep.id), view.signerOfficerIds);
  const { envelopeId } = await createEnvelopeDraft(ctx, {
    title: "Services agreement - " + view.primaryCompanyName,
    companyId: view.primaryCompanyId,
  });
  const { envelopeDocumentId } = await addEnvelopeDocument(ctx, {
    envelopeId,
    source: { kind: "GENERATED", generatedDocumentId: view.generatedDocumentId },
    visibility: "EVERYONE",
  });
  await setEnvelopeRecipients(ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: people.signers.map((signer) => ({
      name: signer.name,
      email: signer.email,
      role: signer.role,
      address: null,
      contactId: signer.contactId,
      officerId: signer.officerId,
      type: "SIGNER",
      group: null,
      order: null,
      requiresAccessCode: false,
      documentIds: [envelopeDocumentId],
    })),
  });
  await scoped.$transaction((tx) =>
    tx.serviceAgreement.update({ where: { id: view.id }, data: { signingEnvelopeId: envelopeId } }),
  );
  return { envelopeId };
}
