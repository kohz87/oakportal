import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { createCompany } from "@/server/companies/create-company";
import { activateAgreement } from "@/server/agreements/activate-agreement";
import { assertNoSigningInProgress } from "@/server/agreements/assert-no-signing-in-progress";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { loadAgreement } from "@/server/agreements/load-agreement";
import { loadAgreementEnvelope } from "@/server/agreements/load-agreement-envelope";
import { onEnvelopeCompleted } from "@/server/agreements/on-envelope-completed";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { terminateAgreement } from "@/server/agreements/terminate-agreement";
import { updateAgreementDraft } from "@/server/agreements/update-agreement-draft";
import { buildDraftPayload } from "@/app/(staff)/money/agreements/_lib/build-draft-payload";
import { draftStateFromView } from "@/app/(staff)/money/agreements/[id]/_lib/draft-state-from-view";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

vi.mock("@/lib/pdf/html-to-pdf", async () => {
  const { makePdfBytes: make } = await import("./helpers/make-pdf-bytes");
  return { htmlToPdf: async () => make(["Engagement letter"]) };
});

const GRANTS: [string, PermissionAction][] = [
  ["billing", "CREATE"], ["billing", "READ"], ["billing", "UPDATE"],
  ["services", "CREATE"], ["services", "READ"], ["services", "UPDATE"],
  ["catalog", "READ"], ["companies", "CREATE"], ["companies", "READ"], ["templates", "READ"],
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"],
  ["vault", "CREATE"], ["vault", "READ"],
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const suffix = uniqueSuffix();
  const primary = await createCompany(ctx, { uen: "2026" + suffix.slice(0, 5).toLowerCase() + "K", name: "Kopi Lane Holdings Pte Ltd" });
  const officer = await db.companyOfficer.create({
    data: { workspaceId: ws.id, companyId: primary.id, role: "DIRECTOR", name: "Mei Ling Tan", isCurrent: true },
  });
  const catalog = await makeServiceCatalog(ws.id);
  const partial = await db.templatePartial.create({
    data: {
      workspaceId: ws.id,
      name: "SOW_Test_" + suffix,
      content: "<p>Annual compliance for {{service.fields.ya}}.</p>",
      placeholders: [{ key: "service.fields.ya", label: "Year of assessment", required: true }],
      category: "AGREEMENT",
      createdById: user.id,
    },
  });
  await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { sowPartialId: partial.id } });
  await db.serviceVariantFeeTemplate.create({
    data: { workspaceId: ws.id, variantId: catalog.variant.id, description: "Annual secretarial fee", defaultAmountCents: BigInt(220000), billingFrequency: "ANNUALLY" },
  });
  const template = await db.documentTemplate.create({
    data: {
      workspaceId: ws.id,
      name: "Engagement letter " + suffix,
      content: "<p>Engagement letter</p>",
      contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Engagement letter" }] }] },
      placeholders: [],
      category: "CONTRACT",
      createdById: user.id,
    },
  });
  const draftInput = {
    primaryCompanyId: primary.id,
    relatedCompanyIds: [],
    templateId: template.id,
    agreementDate: "2026-11-25",
    effectiveDate: null,
    termMonths: 12,
    representativeOfficerIds: [officer.id],
    signerOfficerIds: [officer.id],
    items: [{ serviceVariantId: catalog.variant.id, entityCompanyIds: [primary.id], startDate: "2026-12-01", endDate: null, fieldValues: { ya: "2026" } }],
  };
  const draft = await createAgreementDraft(ctx, draftInput);
  const bodyOf = async () => {
    const view = await loadAgreement(ctx, draft.agreementId);
    return {
      ...draftInput,
      agreementId: draft.agreementId,
      items: view.items.map((item) => ({
        id: item.id,
        serviceVariantId: item.serviceVariantId,
        entityCompanyIds: item.entityCompanyIds,
        startDate: item.startDate,
        endDate: item.endDate,
        fieldValues: item.fieldValues,
        feeLines: item.feeLines.map((fee) => ({ ...fee, amountCents: fee.amountCents + 100 })),
      })),
    };
  };
  return { ws, ctx, user, primary, officer, catalog, draft, draftInput, bodyOf };
}

const agent = (ctx: Awaited<ReturnType<typeof setup>>["ctx"]) => ({ ...ctx, actor: "agent" as const });

const activationAudit = (workspaceId: string, agreementId: string) =>
  db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "SERVICE_AGREEMENT_ACTIVATED", resourceId: agreementId } });

describe("editing a fee of an agreement draft", () => {
  it("changes the amount alone: its currency, custom cadence, place and tiers stay, and the history has the currency and cadence", async () => {
    const { ws, ctx, draft } = await setup("agr-fee-edit");
    try {
      const tieredPricing = { mode: "VOLUME", unitLabel: "page", tiers: ["1", "2", "3", "4", "5", null].map((upTo) => ({ upTo, flatAmount: "2", unitAmount: "1.50" })) };
      const item = await db.serviceAgreementItem.findFirstOrThrow({ where: { agreementId: draft.agreementId } });
      const kept = { currency: "USD", billingFrequency: "CUSTOM" as const, customFrequencyLabel: "Every 2 years", displayOrder: 700, billingTiming: "POSTPAID" as const, postpaidTrigger: "SG_FORM_C_FILED", tieredPricing };
      await db.serviceAgreementFeeLine.updateMany({ where: { itemId: item.id }, data: kept });
      const view = await loadAgreement(ctx, draft.agreementId);
      const state = draftStateFromView(view);
      state.items[0]!.fees[0]!.amountText = "2,300.00";
      const built = buildDraftPayload(view, state);
      await updateAgreementDraft(ctx, { agreementId: draft.agreementId, ...("payload" in built ? built.payload : {}) });
      expect(await db.serviceAgreementFeeLine.findFirstOrThrow({ where: { itemId: item.id } })).toMatchObject({ ...kept, amountCents: BigInt(230000) });
      const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "SERVICE_AGREEMENT_UPDATED" } });
      expect(audit.before).toEqual({ fees: ["Annual secretarial fee: USD 2200.00, CUSTOM (Every 2 years), POSTPAID"] });
      expect(audit.after).toMatchObject({ fees: ["Annual secretarial fee: USD 2300.00, CUSTOM (Every 2 years), POSTPAID"] });
    } finally {
      await deleteTestWorkspace(db, ws.id);
    }
  });
});

describe("agreement fixes", () => {
  it("records a retry by hand after signing as signed", async () => {
    const t = await setup("agreements-fix-retry-signed");
    try {
      const { agreementId } = t.draft;
      await generateEngagementLetter(t.ctx, { agreementId });
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId });
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(0) } });
      const completedAt = new Date("2026-11-30T03:00:00.000Z");
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED", completedAt } });
      await expect(onEnvelopeCompleted(t.ctx, envelopeId)).rejects.toThrow();
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(220000) } });

      expect((await loadAgreement(t.ctx, agreementId)).letterSigned).toBe(true);
      // A reason sent with a signed retry is not kept.
      await activateAgreement(t.ctx, { agreementId, reason: "ignored" });
      const row = await db.serviceAgreement.findFirstOrThrow({ where: { id: agreementId } });
      expect(row).toMatchObject({ activationReason: null, activationRequestedById: null });
      expect(row.signedAt).toEqual(completedAt);
      expect(row.activationSource).toBe("MANUAL");
      expect((await activationAudit(t.ws.id, agreementId)).summary).toBe("Activated the service agreement (1 service, after signing)");
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("treats a letter unlocked after signing as unsigned: the reason is needed and no signing is recorded", async () => {
    const t = await setup("agreements-fix-retry-unlocked");
    try {
      const { agreementId, generatedDocumentId } = t.draft;
      await generateEngagementLetter(t.ctx, { agreementId });
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId });
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(0) } });
      const completedAt = new Date("2026-11-30T03:00:00.000Z");
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED", completedAt } });
      await expect(onEnvelopeCompleted(t.ctx, envelopeId)).rejects.toThrow();
      await unlockGeneratedDocument(t.ctx, { documentId: generatedDocumentId, reason: "Fix a typo in the letter" });
      const { live, revision } = await getEditableDocument(t.ctx, { documentId: generatedDocumentId });
      await saveLiveDocument(t.ctx, { documentId: generatedDocumentId, revision, liveState: live!.state, contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Revised wording of the letter." }] }] } });
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(220000) } });

      expect((await loadAgreement(t.ctx, agreementId)).letterSigned).toBe(false);
      await expect(activateAgreement(t.ctx, { agreementId })).rejects.toMatchObject({ fieldErrors: { reason: [expect.any(String)] } });
      await activateAgreement(t.ctx, { agreementId, reason: "Client agreed the new wording by email" });
      expect((await db.generatedDocument.findFirstOrThrow({ where: { id: generatedDocumentId } })).status).toBe("FINALIZED");
      const row = await db.serviceAgreement.findFirstOrThrow({ where: { id: agreementId } });
      expect(row.signedAt).toBeNull();
      expect(row.activationReason).toBe("Client agreed the new wording by email");
      expect((await activationAudit(t.ws.id, agreementId)).summary).toMatch(/manual\): Client agreed the new wording by email$/);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("counts a signing that happened after the letter was unlocked", async () => {
    const t = await setup("agreements-fix-resigned");
    try {
      const { agreementId, generatedDocumentId } = t.draft;
      await generateEngagementLetter(t.ctx, { agreementId });
      const first = await sendAgreementForSigning(t.ctx, { agreementId });
      await db.esigningEnvelope.update({ where: { id: first.envelopeId }, data: { status: "VOIDED" } });
      await unlockGeneratedDocument(t.ctx, { documentId: generatedDocumentId, reason: "Fix a typo in the letter" });
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId });
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(0) } });
      const completedAt = new Date("2026-12-01T03:00:00.000Z");
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED", completedAt } });
      await expect(onEnvelopeCompleted(t.ctx, envelopeId)).rejects.toThrow();
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(220000) } });

      expect((await loadAgreement(t.ctx, agreementId)).letterSigned).toBe(true);
      await activateAgreement(t.ctx, { agreementId });
      expect((await db.serviceAgreement.findFirstOrThrow({ where: { id: agreementId } })).signedAt).toEqual(completedAt);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("refuses a hand activation of an unsigned letter without a reason", async () => {
    const t = await setup("agreements-fix-no-reason");
    try {
      const { agreementId, generatedDocumentId } = t.draft;
      await generateEngagementLetter(t.ctx, { agreementId });
      for (const reason of [undefined, "", "  ", "ok"]) {
        await expect(activateAgreement(t.ctx, { agreementId, reason })).rejects.toMatchObject({ fieldErrors: { reason: [expect.any(String)] } });
      }
      expect(await db.serviceAgreement.findFirstOrThrow({ where: { id: agreementId } })).toMatchObject({ status: "DRAFT", activationStatus: "NOT_READY" });
      expect((await db.generatedDocument.findFirstOrThrow({ where: { id: generatedDocumentId } })).status).toBe("DRAFT");
      expect(await db.clientService.count({ where: { agreementId } })).toBe(0);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("records the reason and the person of an activation without signing", async () => {
    const t = await setup("agreements-fix-reason");
    try {
      const { agreementId } = t.draft;
      expect((await loadAgreement(t.ctx, agreementId)).letterSigned).toBe(false);
      await activateAgreement(t.ctx, { agreementId, reason: "  Client signed on paper  " });
      const recorded = { activationReason: "Client signed on paper", activationRequestedById: t.user.id };
      expect(await db.serviceAgreement.findFirstOrThrow({ where: { id: agreementId } })).toMatchObject(recorded);
      const audit = await activationAudit(t.ws.id, agreementId);
      expect(audit.summary).toBe("Activated the service agreement (1 service, manual): Client signed on paper");
      expect(audit.actorId).toBe(t.user.id);
      expect(audit.after).toMatchObject(recorded);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("leaves an agreement activated by hand with no envelope unsigned", async () => {
    const t = await setup("agreements-fix-retry-unsigned");
    try {
      const { agreementId } = t.draft;
      await activateAgreement(t.ctx, { agreementId, reason: "Client signed on paper" });
      expect((await db.serviceAgreement.findFirstOrThrow({ where: { id: agreementId } })).signedAt).toBeNull();
      expect((await activationAudit(t.ws.id, agreementId)).summary).toBe("Activated the service agreement (1 service, manual): Client signed on paper");
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("activates only through the envelope send-for-signing created, records a failed activation, then clears it", async () => {
    const t = await setup("agreements-fix-envelope");
    try {
      await generateEngagementLetter(t.ctx, { agreementId: t.draft.agreementId });
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId });
      expect((await db.serviceAgreement.findFirstOrThrow({ where: { id: t.draft.agreementId } })).signingEnvelopeId).toBe(envelopeId);

      // While the real one is out, staff build their own envelope around the same letter and complete it: nothing activates.
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
      const rogue = await createEnvelopeDraft(t.ctx, { title: "Own envelope", companyId: t.primary.id });
      await addEnvelopeDocument(t.ctx, {
        envelopeId: rogue.envelopeId,
        source: { kind: "GENERATED", generatedDocumentId: t.draft.generatedDocumentId },
        visibility: "EVERYONE",
      });
      await db.esigningEnvelope.update({ where: { id: rogue.envelopeId }, data: { status: "COMPLETED", completedAt: new Date() } });
      expect(await onEnvelopeCompleted(t.ctx, rogue.envelopeId)).toEqual({ agreementId: null, activated: false });
      expect((await loadAgreement(t.ctx, t.draft.agreementId)).status).toBe("DRAFT");

      // The real envelope completes but the agreement cannot activate (a fee at zero): recorded, thrown again.
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(0) } });
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED", completedAt: new Date() } });
      await expect(onEnvelopeCompleted(t.ctx, envelopeId)).rejects.toThrow();
      const failed = await loadAgreement(t.ctx, t.draft.agreementId);
      expect(failed.status).toBe("DRAFT");
      expect(failed.activationStatus).toBe("FAILED_RETRYABLE");
      expect(failed.activationLastError).toMatch(/Finish the agreement/);

      // Fixed by hand: activation retries and clears the error.
      await db.serviceAgreementFeeLine.updateMany({ where: { workspaceId: t.ws.id }, data: { amountCents: BigInt(220000) } });
      await activateAgreement(t.ctx, { agreementId: t.draft.agreementId });
      const done = await loadAgreement(t.ctx, t.draft.agreementId);
      expect(done.status).toBe("EFFECTIVE");
      expect(done.activationLastError).toBeNull();
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("puts a finalised letter back to draft when a voided agreement is edited, so the next send renders it again", async () => {
    const t = await setup("agreements-fix-void");
    try {
      await generateEngagementLetter(t.ctx, { agreementId: t.draft.agreementId });
      const first = await sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId });
      expect((await db.generatedDocument.findFirstOrThrow({ where: { id: t.draft.generatedDocumentId } })).status).toBe("FINALIZED");
      await db.esigningEnvelope.update({ where: { id: first.envelopeId }, data: { status: "VOIDED" } });

      await updateAgreementDraft(t.ctx, await t.bodyOf());
      expect((await db.generatedDocument.findFirstOrThrow({ where: { id: t.draft.generatedDocumentId } })).status).toBe("DRAFT");

      const second = await sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId });
      expect(second.envelopeId).not.toBe(first.envelopeId);
      expect((await db.generatedDocument.findFirstOrThrow({ where: { id: t.draft.generatedDocumentId } })).status).toBe("FINALIZED");
      expect((await db.serviceAgreement.findFirstOrThrow({ where: { id: t.draft.agreementId } })).signingEnvelopeId).toBe(second.envelopeId);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("treats an envelope past its expiry as expired: it no longer blocks editing and reads Expired", async () => {
    const t = await setup("agreements-fix-lapsed");
    try {
      await generateEngagementLetter(t.ctx, { agreementId: t.draft.agreementId });
      const first = await sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId });
      await db.esigningEnvelope.update({ where: { id: first.envelopeId }, data: { status: "SENT", expiresAt: new Date(Date.now() + 3_600_000) } });
      await expect(updateAgreementDraft(t.ctx, await t.bodyOf())).rejects.toThrow(/out for signing/);
      await expect(assertNoSigningInProgress(t.ctx, t.draft.generatedDocumentId)).rejects.toBeInstanceOf(ConflictError);
      expect((await loadAgreementEnvelope(t.ctx, t.draft.generatedDocumentId))?.status).toBe("SENT");
      // The stored status is still SENT, but the expiry has passed (the expiry job has not run yet).
      await db.esigningEnvelope.update({ where: { id: first.envelopeId }, data: { expiresAt: new Date(Date.now() - 60_000) } });
      expect((await loadAgreementEnvelope(t.ctx, t.draft.generatedDocumentId))?.status).toBe("EXPIRED");
      await updateAgreementDraft(t.ctx, await t.bodyOf());
      // By-hand activation agrees: a lapsed envelope no longer counts as signing in progress.
      await expect(assertNoSigningInProgress(t.ctx, t.draft.generatedDocumentId)).resolves.toBeUndefined();
      const second = await sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId });
      expect(second.envelopeId).not.toBe(first.envelopeId);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("refuses by-hand activation while the letter is out, and refuses agents on activate and send", async () => {
    const t = await setup("agreements-fix-guards");
    try {
      await generateEngagementLetter(t.ctx, { agreementId: t.draft.agreementId });
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId });
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
      await expect(activateAgreement(t.ctx, { agreementId: t.draft.agreementId })).rejects.toBeInstanceOf(ConflictError);
      await expect(activateAgreement(agent(t.ctx), { agreementId: t.draft.agreementId })).rejects.toBeInstanceOf(PermissionError);
      await expect(sendAgreementForSigning(agent(t.ctx), { agreementId: t.draft.agreementId })).rejects.toBeInstanceOf(PermissionError);
      expect((await loadAgreement(t.ctx, t.draft.agreementId)).status).toBe("DRAFT");
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("starts new services as CONFIGURED, and links an existing service without adding a second set of fees", async () => {
    const t = await setup("agreements-fix-link");
    try {
      const manual = await db.clientService.create({
        data: {
          workspaceId: t.ws.id, companyId: t.primary.id, source: "MANUAL", serviceVariantId: t.catalog.variant.id,
          familyName: "Secretarial", serviceName: "Annual secretarial", status: "ACTIVE", serviceCadence: "ANNUALLY",
          startDate: new Date("2026-01-01T00:00:00.000Z"),
        },
      });
      await db.clientServiceFeeLine.create({
        data: { workspaceId: t.ws.id, clientServiceId: manual.id, description: "Existing fee", amountCents: BigInt(100000), currency: "SGD", billingFrequency: "ANNUALLY", billingTiming: "PREPAID" },
      });
      await generateEngagementLetter(t.ctx, { agreementId: t.draft.agreementId });
      await activateAgreement(t.ctx, { agreementId: t.draft.agreementId, reason: "Client signed on paper" });
      const linked = await db.clientService.findFirstOrThrow({ where: { id: manual.id }, include: { feeLines: true } });
      expect(linked.agreementId).toBe(t.draft.agreementId);
      expect(linked.feeLines.map((fee) => fee.description)).toEqual(["Existing fee"]);

      const t2 = await setup("agreements-fix-new");
      try {
        await activateAgreement(t2.ctx, { agreementId: t2.draft.agreementId, reason: "Client signed on paper" });
        const created = await db.clientService.findMany({ where: { agreementId: t2.draft.agreementId } });
        expect(created.map((service) => service.billingDisposition)).toEqual(["CONFIGURED"]);
      } finally {
        await deleteTestWorkspace(db, t2.ws.id);
      }
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("never leaves a cancelled agreement with live services when terminate races activation", async () => {
    const t = await setup("agreements-fix-race");
    try {
      await Promise.allSettled([
        activateAgreement(t.ctx, { agreementId: t.draft.agreementId, reason: "Client signed on paper" }),
        terminateAgreement(t.ctx, { agreementId: t.draft.agreementId, reason: "Client withdrew" }),
      ]);
      const agreement = await db.serviceAgreement.findFirstOrThrow({ where: { id: t.draft.agreementId } });
      const live = await db.clientService.count({ where: { agreementId: t.draft.agreementId, status: { not: "ENDED" } } });
      if (agreement.status === "CANCELLED") expect(live).toBe(0);
      else expect(agreement.status).toBe("EFFECTIVE");
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });
  it("refuses two signers who share one email before it creates any envelope", async () => {
    const t = await setup("agreements-fix-dup-email");
    try {
      const contact = await db.contact.create({ data: { workspaceId: t.ws.id, fullName: "Mei Ling Tan" } });
      await db.contactDetail.create({ data: { workspaceId: t.ws.id, contactId: contact.id, detailType: "EMAIL", value: "family@kopilane.example", isPrimary: true } });
      const second = await db.companyOfficer.create({
        data: { workspaceId: t.ws.id, companyId: t.primary.id, role: "DIRECTOR", name: "Wei Jie Tan", isCurrent: true, contactId: contact.id },
      });
      await db.companyOfficer.update({ where: { id: t.officer.id }, data: { contactId: contact.id } });
      await updateAgreementDraft(t.ctx, { ...(await t.bodyOf()), signerOfficerIds: [t.officer.id, second.id] });
      await generateEngagementLetter(t.ctx, { agreementId: t.draft.agreementId });
      await expect(sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId })).rejects.toThrow(/same email/);
      expect(await db.esigningEnvelope.count({ where: { workspaceId: t.ws.id } })).toBe(0);
      await updateAgreementDraft(t.ctx, await t.bodyOf());
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("stores the id of an envelope that already holds the letter, so its completion activates the agreement", async () => {
    const t = await setup("agreements-fix-orphan");
    try {
      await generateEngagementLetter(t.ctx, { agreementId: t.draft.agreementId });
      await finaliseGeneratedDocument(t.ctx, { documentId: t.draft.generatedDocumentId });
      const orphan = await createEnvelopeDraft(t.ctx, { title: "Services agreement", companyId: t.primary.id });
      await addEnvelopeDocument(t.ctx, {
        envelopeId: orphan.envelopeId,
        source: { kind: "GENERATED", generatedDocumentId: t.draft.generatedDocumentId },
        visibility: "EVERYONE",
      });
      const result = await sendAgreementForSigning(t.ctx, { agreementId: t.draft.agreementId });
      expect(result.envelopeId).toBe(orphan.envelopeId);
      expect((await db.serviceAgreement.findFirstOrThrow({ where: { id: t.draft.agreementId } })).signingEnvelopeId).toBe(orphan.envelopeId);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });
});
