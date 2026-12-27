import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { resolveClientEmailRecipients } from "@/server/communication/resolve-client-email-recipients";
import { addEnvelopeDocument } from "./add-envelope-document";
import { agentEnvelopeDelivery } from "./agent-envelope-delivery";
import { agentEnvelopeTitle } from "./agent-envelope-title";
import { assertInNoOtherDraft } from "./assert-in-no-other-draft";
import { madeDocumentsOf } from "./made-documents-of";
import { autoPlaceSignatureFields } from "./auto-place-signature-fields";
import type { SendProblem } from "./find-send-problems";
import { createEnvelopeDraft } from "./create-envelope-draft";
import { loadDraftCc } from "./load-draft-cc";
import { loadAgentEnvelopeSources } from "./load-agent-envelope-sources";
import { prepareAgentEnvelopeSchema } from "./prepare-agent-envelope-schema";
import { setEnvelopeDelivery } from "./set-envelope-delivery";
import { setEnvelopeRecipients } from "./set-envelope-recipients";
import { validateEnvelopeForSend } from "./validate-envelope-for-send";

export interface PreparedAgentEnvelope {
  envelopeId: string;
  title: string;
  status: "DRAFT";
  // Names only: the addresses stay on the server and go out only when a person sends the envelope.
  signers: { contactId: string; name: string }[];
  sendProblems: SendProblem[];
  // Text that cannot be printed; it does not stop a send. Email addresses are left out.
  sendWarnings: string[];
}

// Starts a draft envelope for a company's contacts, with the documents and signers already placed, and never sends it. Every check
// that can refuse runs before the draft is created, so a refusal leaves nothing behind. A failure after that point is reported
// with the draft's id, because the draft exists and a person has to finish or discard it. The send is a separate proposal.
export async function prepareAgentEnvelope(ctx: Ctx, input: unknown): Promise<PreparedAgentEnvelope> {
  const data = parseOrThrow(prepareAgentEnvelopeSchema, input);
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "esigning", "update");
  await requirePermission(ctx, "esigning", "read");
  await requirePermission(ctx, "contacts", "read");
  const sensitive = "Remove ID numbers and secrets from this envelope.";
  if (data.title) assertNoSensitiveText(data.title, sensitive);
  if (data.message) assertNoSensitiveText(data.message, sensitive);

  const sources = await loadAgentEnvelopeSources(ctx, data.companyId, data.documents);
  const db = getScopedDb(ctx);
  await assertInNoOtherDraft(db, ctx, await madeDocumentsOf(db, sources.map(({ source }) => source)), null);
  const uniqueIds = [...new Set(data.signerContactIds)];
  const target = await resolveClientEmailRecipients(ctx, data.companyId, uniqueIds);
  // Two contacts with one address would get one signer row, and the second would hit a unique-email clash at save time.
  if (target.recipients.length < uniqueIds.length) {
    throw new ValidationError("Two of these contacts share one email address. Choose one of them.", {
      contactIds: ["Two of the chosen contacts share an email address."],
    });
  }
  const title = data.title ?? agentEnvelopeTitle(sources.map((source) => source.name));
  const { envelopeId } = await createEnvelopeDraft(ctx, { title, companyId: data.companyId, message: data.message });

  let sendProblems: SendProblem[];
  let sendWarnings: string[];
  try {
    // Delivery goes first: a signer's access mode is derived from the delivery method stored at the time they are saved.
    await setEnvelopeDelivery(ctx, { envelopeId, ...agentEnvelopeDelivery() });
    const documentIds: string[] = [];
    for (const source of sources) {
      const added = await addEnvelopeDocument(ctx, { envelopeId, source: source.source, visibility: "EVERYONE" });
      documentIds.push(added.envelopeDocumentId);
    }
    await setEnvelopeRecipients(ctx, {
      envelopeId,
      signingOrder: "PARALLEL",
      recipients: [
        ...target.recipients.map((recipient, index) => ({
          type: "SIGNER" as const,
          name: recipient.name,
          email: recipient.email,
          contactId: recipient.contactId,
          role: "Signer",
          order: index + 1,
          requiresAccessCode: false,
          documentIds,
        })),
        // The list replaces every recipient, so the CC copies the draft started with are passed on.
        ...(await loadDraftCc(ctx, envelopeId)),
      ],
    });
    await autoPlaceSignatureFields(ctx, { envelopeId });
    const check = await validateEnvelopeForSend(ctx, { envelopeId }, { withoutAddresses: true });
    sendProblems = check.problems;
    sendWarnings = check.warnings;
  } catch (err) {
    // The detail goes to the server log only: a database or PDF error text must not reach the agent.
    const errorId = logUnexpectedError("prepare_envelope failed after the draft was created", err);
    throw new ConflictError(
      "Envelope draft " + envelopeId + " was started but not finished (error " + errorId + "). A person can finish or discard it.",
    );
  }
  return {
    envelopeId,
    title,
    status: "DRAFT",
    signers: target.recipients.map((recipient) => ({ contactId: recipient.contactId, name: recipient.name })),
    sendProblems,
    sendWarnings,
  };
}
