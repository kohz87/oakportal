import { z } from "zod";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ENVELOPE_SEND_KEY } from "@/server/intake/appliers/onboarding-field-keys";
import { assertDraftEnvelope } from "@/server/esigning/assert-draft-envelope";
import { envelopeDraftDigest } from "@/server/esigning/envelope-draft-digest";
import { findSendProblems } from "@/server/esigning/find-send-problems";
import { findSendWarnings } from "@/server/esigning/find-send-warnings";
import { loadEnvelope } from "@/server/esigning/load-envelope";
import { loadSendSnapshot } from "@/server/esigning/load-send-snapshot";
import { sendProblemsMessage } from "@/server/esigning/send-problems-message";
import { createAgentProposal } from "../propose";
import { findPendingAgentProposal } from "../find-pending-agent-proposal";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes sending a ready draft for signing. A person approves it, and only then is it sent (needs esigning:update). The digest
// pins the draft as it is now, so an approved send refuses if anything changed after this proposal.
export const sendEnvelopeProposalTool = defineMcpTool({
  name: "send_envelope_proposal",
  inputShape: {
    envelopeId: z.string().trim().min(1).max(64),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "esigning", "update");
    const envelope = await loadEnvelope(ctx, args.envelopeId);
    assertDraftEnvelope(envelope);
    // Approving a share-link send would flip the status without telling anyone, so only email envelopes can be proposed.
    if (envelope.deliveryMethod !== "EMAIL") {
      throw new ConflictError("This envelope uses a manual link; a person sends it from the envelope page.");
    }
    const snapshot = await loadSendSnapshot(ctx, envelope);
    const problems = findSendProblems(snapshot);
    if (problems.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const problem of problems) (fieldErrors[problem.code] ??= []).push(problem.message);
      throw new ValidationError(sendProblemsMessage(problems), fieldErrors);
    }
    const dedupeKey = "sendEnvelope:" + envelope.id;
    if (await findPendingAgentProposal(ctx, "esigning", dedupeKey)) {
      throw new ConflictError("A send for this envelope is already waiting for a person to approve it.");
    }
    const digest = await envelopeDraftDigest(ctx, envelope.id);
    const signers = snapshot.recipients.filter((recipient) => recipient.type === "SIGNER");
    const copies = snapshot.recipients.length - signers.length;
    const label =
      "Send " + envelope.title + " by email to " + signers.length + " signer" + (signers.length === 1 ? "" : "s") +
      (copies > 0 ? ", copy to " + copies + " other" + (copies === 1 ? "" : "s") : "");
    // Email addresses are left out of the warnings, as they are out of the rest of the proposal.
    const warnings = findSendWarnings({ ...snapshot, recipients: snapshot.recipients.map((r) => ({ ...r, email: null })) });
    // Names only: the proposal fields are visible to reviewers who may not read contacts, so addresses stay out of them.
    const who =
      "Send to " + signers.length + " signer" + (signers.length === 1 ? "" : "s") + ": " + signers.map((s) => s.name).join(", ") +
      (copies > 0 ? ". Copy to: " + snapshot.recipients.filter((r) => r.type !== "SIGNER").map((r) => r.name).join(", ") : "") +
      (warnings.length > 0 ? ". Check before sending: " + warnings.join("; ") : "");
    return createAgentProposal(ctx, {
      resource: "esigning",
      companyId: envelope.companyId,
      title: "Send for signing: " + envelope.title,
      summary: "Proposed sending " + envelope.title + " for signing.",
      changes: { op: "sendEnvelope", envelopeId: envelope.id, digest, dedupeKey },
      fields: [{ fieldKey: ENVELOPE_SEND_KEY, label, incomingValue: who }],
    });
  },
});
