import { ConflictError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { missingFieldName } from "@/lib/templates/fields/missing-field-name";
import { assertInNoOtherDraft } from "@/server/esigning/assert-in-no-other-draft";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { effectiveStatusWhere } from "@/server/esigning/effective-status-where";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { putEnvelopeDocument } from "@/server/esigning/put-envelope-document";
import { readPageCount } from "@/server/esigning/read-page-count";
import { resolveGeneratedSource } from "@/server/esigning/resolve-generated-source";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { letterScopeProblem } from "@/server/generation/agreement/letter-scope-problem";
import { listAgreementDocuments } from "@/server/generation/agreement/list-agreement-documents";
import { ensureGeneratedPdf } from "@/server/generation/ensure-generated-pdf";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { loadLiveDocument } from "@/server/generation/load-live-document";
import { assertNothingBlank } from "@/server/generation/signing/assert-nothing-blank";
import { assertSignersStand } from "@/server/generation/signing/assert-signers-stand";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";
import { viewProblems } from "./agreement-problems";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { chooseLetter } from "./choose-letter";
import { generateEngagementLetter } from "./generate-engagement-letter";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";
import { loadAgreement } from "./load-agreement";
import { planLetterSigners } from "./plan-letter-signers";

// The work of sendAgreementForSigning, which has checked the rights. The envelope and the letter in it are written in one transaction that holds the letter, so two at the same moment make one, and an empty one never stays.
export async function prepareAgreementEnvelope(ctx: Ctx, data: { agreementId: string; letterId?: string; withoutJoined: string[] }): Promise<{ envelopeId: string }> {
  const view = await loadAgreement(ctx, data.agreementId);
  assertAgreementDraft(view);
  const scoped = getScopedDb(ctx);
  const link = (tx: ScopedTx, envelopeId: string) => tx.serviceAgreement.update({ where: { id: view.id }, data: { signingEnvelopeId: envelopeId } });
  const live = await scoped.esigningEnvelopeDocument.findFirst({ where: { generatedDocumentId: view.generatedDocumentId, envelope: liveAgreementEnvelopeWhere() }, select: { envelopeId: true } });
  if (live) {
    // An envelope the agreement doesn't know yet, or it knows an empty one of an earlier, half-finished press: link it, so its completion can activate the agreement.
    await scoped.$transaction((tx) => link(tx, live.envelopeId));
    return { envelopeId: live.envelopeId };
  }

  const documents = await listAgreementDocuments(ctx, view.id);
  const letterId = chooseLetter(view, documents, data.letterId);
  const isOwn = letterId === view.generatedDocumentId;
  const { envelope } = documents.find(({ id }) => id === letterId) ?? { envelope: null };
  if (envelope && envelope.where !== "In a draft envelope") return { envelopeId: envelope.id };
  // What the letter itself says is checked against this agreement, whoever chose it and wherever it was made.
  const assertSaysTheSame = async (letter: Parameters<typeof letterScopeProblem>[1]) => {
    const problem = await letterScopeProblem(ctx, letter, isOwn ? undefined : view.id);
    if (problem) throw new ConflictError(problem);
  };
  const before = await loadLiveDocument(ctx, letterId);
  if (before.status === "DRAFT") await requirePermission(ctx, "vault", "create");
  if (!isOwn) {
    await assertSaysTheSame(before);
    if (envelope) return { envelopeId: envelope.id };
    assertNothingBlank([before]);
    if (before.status === "DRAFT") await finaliseGeneratedDocument(ctx, { documentId: letterId }, { queueSharePointFiling: false });
  }

  const problems = isOwn ? viewProblems(view) : [];
  if (problems.length > 0) throw new ValidationError("Finish the agreement before sending it for signing.", { agreement: problems });
  if (isOwn && before.status === "DRAFT") {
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
    await finaliseGeneratedDocument(ctx, { documentId: letterId }, { queueSharePointFiling: false });
  }
  // Before an envelope is made for it: a letter that was final already is not rendered again, so it may say something else than the agreement now.
  const letter = await loadLiveDocument(ctx, letterId);
  await assertSaysTheSame(letter);
  await assertSignersStand(ctx, letter);
  const companyId = letter.companyId ?? view.primaryCompanyId;
  const signers = await planLetterSigners(ctx, { ...view, primaryCompanyId: companyId }, letter);
  if (signers.length === 0) throw new ValidationError("Nobody signs this letter. Open it, choose who signs for the client, then send it again.");
  await ensureGeneratedPdf(ctx, letterId);
  const resolved = await resolveGeneratedSource(ctx, letterId);
  const pageCount = await readPageCount(resolved.bytes);
  const title = "Services agreement - " + view.primaryCompanyName;
  let envelopeDocumentId = "";
  const { envelopeId, isNew } = await createEnvelopeDraft(ctx, { title, companyId }, {
    instead: async (tx) => {
      await lockGeneratedDocument(tx, ctx.workspaceId, letterId);
      const open = { deletedAt: null, ...effectiveStatusWhere(["DRAFT", "SENT", "IN_PROGRESS"], new Date()) } as never;
      const there = await tx.esigningEnvelopeDocument.findFirst({ where: { generatedDocumentId: letterId, envelope: open }, select: { envelopeId: true } });
      if (!there) await assertInNoOtherDraft(tx, [letterId], null);
      if (there && isOwn) await link(tx, there.envelopeId);
      return there?.envelopeId ?? null;
    },
    fill: async (tx, id) => {
      if (isOwn) await link(tx, id);
      ({ envelopeDocumentId } = await putEnvelopeDocument(tx, ctx, { id, title }, { sourceKind: "GENERATED", visibility: "EVERYONE", resolved, pageCount }));
    },
  });
  // Another press made it a moment ago and gives it its signers.
  if (!isNew) return { envelopeId };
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
