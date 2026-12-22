import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { createCompany } from "@/server/companies/create-company";
import { activateAgreement } from "@/server/agreements/activate-agreement";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { loadAgreement } from "@/server/agreements/load-agreement";
import { onEnvelopeCompleted } from "@/server/agreements/on-envelope-completed";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { terminateAgreement } from "@/server/agreements/terminate-agreement";
import { updateAgreementDraft } from "@/server/agreements/update-agreement-draft";
import { listCompanyAgreements } from "@/server/agreements/list-company-agreements";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

// The letter PDF is rendered by a headless browser; the test swaps it for a small PDF so it runs anywhere.
vi.mock("@/lib/pdf/html-to-pdf", async () => {
  const { makePdfBytes: make } = await import("./helpers/make-pdf-bytes");
  return { htmlToPdf: async () => make(["Engagement letter"]) };
});


// Counts what is logged as unexpected, and lets a test make the letter's queued filing point at a connector that is gone by the time it is inserted.
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: vi.fn() }));
const planned = vi.hoisted(() => ({ connectorGone: false }));
vi.mock("@/server/agreements/plan-letter-filing-on-activation", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/agreements/plan-letter-filing-on-activation")>();
  return {
    planLetterFilingOnActivation: async (...args: Parameters<typeof real.planLetterFilingOnActivation>) => {
      const row = await real.planLetterFilingOnActivation(...args);
      return row && planned.connectorGone ? { ...row, connectorId: "gone" } : row;
    },
  };
});

const GRANTS: [string, PermissionAction][] = [
  ["billing", "CREATE"],
  ["billing", "READ"],
  ["billing", "UPDATE"],
  ["services", "CREATE"],
  ["services", "READ"],
  ["services", "UPDATE"],
  ["catalog", "READ"],
  ["companies", "CREATE"],
  ["companies", "READ"],
  ["templates", "READ"],
  ["generation", "CREATE"],
  ["generation", "READ"],
  ["generation", "UPDATE"],
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
  ["companies", "UPDATE"],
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
  const related = await createCompany(ctx, { uen: "2027" + suffix.slice(0, 5).toLowerCase() + "K", name: "Harbourline Logistics Pte Ltd" });
  const officer = await db.companyOfficer.create({
    data: { workspaceId: ws.id, companyId: primary.id, role: "DIRECTOR", name: "Mei Ling Tan", isCurrent: true },
  });
  const catalog = await makeServiceCatalog(ws.id);
  const partial = await db.templatePartial.create({
    data: {
      workspaceId: ws.id,
      name: "SOW_Test_" + suffix,
      content: "<p>Annual compliance for year of assessment {{service.fields.ya}}.</p>",
      placeholders: [{ key: "service.fields.ya", label: "Year of assessment", required: true }],
      category: "AGREEMENT",
      createdById: user.id,
    },
  });
  await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { sowPartialId: partial.id } });
  await db.serviceVariantFeeTemplate.create({
    data: {
      workspaceId: ws.id,
      variantId: catalog.variant.id,
      description: "Annual secretarial fee",
      defaultAmountCents: BigInt(220000),
      billingFrequency: "ANNUALLY",
    },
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
    relatedCompanyIds: [related.id],
    templateId: template.id,
    agreementDate: "2026-11-25",
    effectiveDate: null,
    termMonths: 12,
    representativeOfficerIds: [officer.id],
    signerOfficerIds: [officer.id],
    items: [{ serviceVariantId: catalog.variant.id, entityCompanyIds: [primary.id, related.id], startDate: "2026-12-01", endDate: null, fieldValues: { ya: "2026" } }],
  };
  return { ws, ctx, user, primary, related, officer, catalog, partial, template, draftInput };
}

describe("service agreements", () => {
  it("drafts, letters, sends for signing, activates on completion, and is idempotent", async () => {
    const t = await setup("agreements-flow");
    try {
      const draft = await createAgreementDraft(t.ctx, t.draftInput);
      const view = await loadAgreement(t.ctx, draft.agreementId);
      expect(view.status).toBe("DRAFT");
      expect(view.entities.map((e) => e.companyId)).toEqual([t.primary.id, t.related.id]);
      expect(view.items).toHaveLength(1);
      // One fee line per company covered, copied from the variant's fee template.
      expect(view.items[0].feeLines.map((f) => [f.companyId, f.amountCents])).toEqual([
        [t.primary.id, 220000],
        [t.related.id, 220000],
      ]);

      // The letter exists as a draft document and renders to a PDF.
      const letter = await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId });
      expect(letter.status).toBe("GENERATED");
      const document = await db.generatedDocument.findFirstOrThrow({ where: { id: draft.generatedDocumentId } });
      expect(document.pdfFileId).not.toBeNull();

      // Sending prepares a draft envelope with the finalised letter and the officer as signer.
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
      const again = await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
      expect(again.envelopeId).toBe(envelopeId);
      const envelope = await db.esigningEnvelope.findFirstOrThrow({
        where: { id: envelopeId },
        include: { documents: true, recipients: true },
      });
      expect(envelope.status).toBe("DRAFT");
      expect(envelope.documents).toHaveLength(1);
      expect(envelope.documents[0].generatedDocumentId).toBe(draft.generatedDocumentId);
      expect(envelope.recipients.map((r) => r.officerId)).toEqual([t.officer.id]);

      // A draft cannot be edited while its letter is out for signing.
      await expect(updateAgreementDraft(t.ctx, { ...t.draftInput, agreementId: draft.agreementId })).rejects.toThrow(/out for signing/);

      // The envelope completes; the hook activates the agreement.
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED", completedAt: new Date() } });
      const done = await onEnvelopeCompleted(t.ctx, envelopeId);
      expect(done).toEqual({ agreementId: draft.agreementId, activated: true });

      const active = await loadAgreement(t.ctx, draft.agreementId);
      expect(active.status).toBe("EFFECTIVE");
      expect(active.liveServiceCount).toBe(2);
      const services = await db.clientService.findMany({
        where: { agreementId: draft.agreementId },
        include: { feeLines: true },
        orderBy: { companyId: "asc" },
      });
      expect(services).toHaveLength(2);
      for (const service of services) {
        expect(service.source).toBe("AGREEMENT");
        expect(service.status).toBe("ACTIVE");
        expect(service.feeLines).toHaveLength(1);
        expect(service.feeLines[0].amountCents).toBe(BigInt(220000));
        expect(service.feeLines[0].sourceAgreementFeeLineId).not.toBeNull();
      }

      // Second call and manual activation change nothing.
      expect(await onEnvelopeCompleted(t.ctx, envelopeId)).toEqual({ agreementId: draft.agreementId, activated: false });
      const manual = await activateAgreement(t.ctx, { agreementId: draft.agreementId });
      expect(manual.alreadyActive).toBe(true);
      expect(await db.clientService.count({ where: { agreementId: draft.agreementId } })).toBe(2);

      const listed = await listCompanyAgreements(t.ctx, t.primary.id);
      expect(listed.map((row) => row.id)).toContain(draft.agreementId);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  }, 30_000);

  it("a director who has left is taken out of the letter when it is sent, and it goes only after somebody was told", async () => {
    const t = await setup("agreements-left");
    try {
      const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
      await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: { type: "doc", content: [line("Between us and"), line("{{#each officers as officer}}"), line("Director {{officer.name}}"), line("{{/each}}")] } } });
      const leaver = await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: t.primary.id, role: "DIRECTOR", name: "ZZ Leaver", isCurrent: true } });
      const draft = await createAgreementDraft(t.ctx, t.draftInput);
      expect(await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId })).toMatchObject({ status: "GENERATED", people: "", left: [], joined: [] });
      const letter = () => db.generatedDocument.findUniqueOrThrow({ where: { id: draft.generatedDocumentId } });
      expect((await letter()).content).toContain("Director ZZ Leaver");
      await db.companyOfficer.update({ where: { id: leaver.id }, data: { isCurrent: false, cessationDate: new Date(Date.now() - 86_400_000) } });
      const send = (withoutJoined: string[] = []) => sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId, withoutJoined });
      await expect(send()).rejects.toThrow("ZZ Leaver is no longer listed for this company, so they were taken out of this letter. Read the letter, then send it again.");
      expect(await letter()).toMatchObject({ status: "DRAFT", content: expect.not.stringContaining("ZZ Leaver") });
      expect((await letter()).content).toContain("Director Mei Ling Tan");
      // Whoever joined since is asked about each time, until they are put in or left out by name.
      await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: t.primary.id, role: "DIRECTOR", name: "ZZ Joiner", isCurrent: true } });
      for (const left of [[], ["ZZ Leaver"]]) await expect(send(left)).rejects.toMatchObject({ message: "ZZ Joiner is now listed for this company but not in this letter.", fieldErrors: { joined: ["ZZ Joiner"] } });
      expect(await letter()).toMatchObject({ status: "DRAFT", content: expect.not.stringContaining("ZZ Joiner") });
      expect((await send(["ZZ Joiner"])).envelopeId).toBeTruthy();
      expect((await letter()).status).toBe("FINALIZED");
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  }, 30_000);

  it("refuses to send an agreement with a fee still at zero, and cancels a draft", async () => {
    const t = await setup("agreements-cancel");
    try {
      const draft = await createAgreementDraft(t.ctx, {
        ...t.draftInput,
        relatedCompanyIds: [],
        items: [{ ...t.draftInput.items[0], entityCompanyIds: [t.primary.id], fieldValues: {} }],
      });
      await expect(sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId })).rejects.toBeInstanceOf(ValidationError);

      const cancelled = await terminateAgreement(t.ctx, { agreementId: draft.agreementId, reason: "Client withdrew the proposal" });
      expect(cancelled.endedServiceCount).toBe(0);
      expect((await loadAgreement(t.ctx, draft.agreementId)).status).toBe("CANCELLED");
      const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.ws.id, action: "SERVICE_AGREEMENT_TERMINATED", resourceId: draft.agreementId } });
      expect(audit.summary).toBe("Cancelled the draft agreement: Client withdrew the proposal");
      expect((await listCompanyAgreements(t.ctx, t.primary.id)).find((row) => row.id === draft.agreementId)?.activatedAt).toBeNull();
      await expect(activateAgreement(t.ctx, { agreementId: draft.agreementId })).rejects.toThrow(/cancelled/);
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  // SharePoint on, the company linked to a folder, the letter drafted and rendered.
  async function withSharePoint(label: string) {
    const t = await setup(label);
    await makeSharePointConnector(t.ws.id);
    const { drive } = installFakeDrive();
    const folder = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "Kopi Lane Holdings Pte Ltd");
    await linkCompanyFolder(t.ctx, { companyId: t.primary.id, folderItemId: folder.id });
    const draft = await createAgreementDraft(t.ctx, t.draftInput);
    await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId });
    return { t, draft };
  }
  const letterRows = (workspaceId: string, documentId: string) => db.esigningSharePointFiling.findMany({ where: { workspaceId, generatedDocumentId: documentId } });

  it("queues no SharePoint filing for the letter when it is sent for signing", async () => {
    const { t, draft } = await withSharePoint("agreements-sp-send");
    try {
      await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
      expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: draft.generatedDocumentId } })).status).toBe("FINALIZED");
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(0);
    } finally {
      expectAllScripted();
      clearTokenCache();
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("queues the letter's filing when the agreement is activated by hand, also after a voided envelope", async () => {
    const direct = await withSharePoint("agreements-sp-manual");
    try {
      await activateAgreement(direct.t.ctx, { agreementId: direct.draft.agreementId, reason: "Client signed on paper" });
      expect(await letterRows(direct.t.ws.id, direct.draft.generatedDocumentId)).toHaveLength(1);
    } finally {
      await deleteTestWorkspace(db, direct.t.ws.id);
    }
    const { t, draft } = await withSharePoint("agreements-sp-void");
    try {
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(0);
      await activateAgreement(t.ctx, { agreementId: draft.agreementId, reason: "Client signed on paper" });
      const rows = await letterRows(t.ws.id, draft.generatedDocumentId);
      expect(rows).toHaveLength(1);
      // Queued after the activation committed, with an audit entry of its own.
      expect(await db.auditLog.count({ where: { workspaceId: t.ws.id, action: "ESIGNING_SHAREPOINT_FILING_QUEUED", resourceId: draft.generatedDocumentId } })).toBe(1);
      expect(rows[0]).toMatchObject({ status: "PENDING", generatedRevision: (await db.generatedDocument.findUniqueOrThrow({ where: { id: draft.generatedDocumentId } })).revision });
    } finally {
      expectAllScripted();
      clearTokenCache();
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("does not file the unsigned letter when it is activated by hand after its envelope completed", async () => {
    const { t, draft } = await withSharePoint("agreements-sp-done");
    try {
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED" } });
      await activateAgreement(t.ctx, { agreementId: draft.agreementId });
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(0);
    } finally {
      expectAllScripted();
      clearTokenCache();
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("files a letter unlocked after its envelope completed when it is activated by hand", async () => {
    const { t, draft } = await withSharePoint("agreements-sp-unlocked");
    try {
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED" } });
      // The folder is not linked while the corrected letter is finalised, so nothing is queued then; it is linked again before activation.
      const links = await db.companySharePointFolder.findMany({ where: { workspaceId: t.ws.id } });
      await db.companySharePointFolder.deleteMany({ where: { workspaceId: t.ws.id } });
      await unlockGeneratedDocument(t.ctx, { documentId: draft.generatedDocumentId, reason: "Fix a typo in the letter" });
      await finaliseGeneratedDocument(t.ctx, { documentId: draft.generatedDocumentId });
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(0);
      await db.companySharePointFolder.createMany({ data: links });
      await activateAgreement(t.ctx, { agreementId: draft.agreementId, reason: "Client agreed the new wording by email" });
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(1);
    } finally {
      expectAllScripted();
      clearTokenCache();
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  // Sends the letter for signing, voids the envelope, and breaks the letter's PDF (its fingerprint no longer matches), so reading it for filing fails.
  async function voidedWithBrokenPdf(t: Awaited<ReturnType<typeof setup>>, draft: { agreementId: string; generatedDocumentId: string }) {
    const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: draft.generatedDocumentId } });
    await db.storedFile.update({ where: { id: doc.pdfFileId! }, data: { sha256: "0".repeat(64) } });
  }

  it("activates the agreement when planning the letter's filing fails, and logs the failure once", async () => {
    const { t, draft } = await withSharePoint("agreements-sp-planfail");
    try {
      await voidedWithBrokenPdf(t, draft);
      vi.mocked(logUnexpectedError).mockClear();
      await activateAgreement(t.ctx, { agreementId: draft.agreementId, reason: "Client signed on paper" });
      expect((await loadAgreement(t.ctx, draft.agreementId)).status).toBe("EFFECTIVE");
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(0);
      expect(logUnexpectedError).toHaveBeenCalledTimes(1);
    } finally {
      expectAllScripted();
      clearTokenCache();
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("does not look at the letter or log anything when SharePoint is off", async () => {
    const t = await setup("agreements-sp-offplan");
    try {
      const draft = await createAgreementDraft(t.ctx, t.draftInput);
      await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId });
      await voidedWithBrokenPdf(t, draft);
      vi.mocked(logUnexpectedError).mockClear();
      await activateAgreement(t.ctx, { agreementId: draft.agreementId, reason: "Client signed on paper" });
      expect((await loadAgreement(t.ctx, draft.agreementId)).status).toBe("EFFECTIVE");
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(0);
      expect(logUnexpectedError).not.toHaveBeenCalled();
    } finally {
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("still activates the agreement when the letter's filing cannot be inserted (the connector is gone by then), and logs it", async () => {
    const { t, draft } = await withSharePoint("agreements-sp-insertfail");
    try {
      const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: draft.agreementId });
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
      planned.connectorGone = true;
      vi.mocked(logUnexpectedError).mockClear();
      await activateAgreement(t.ctx, { agreementId: draft.agreementId, reason: "Client signed on paper" });
      expect((await loadAgreement(t.ctx, draft.agreementId)).status).toBe("EFFECTIVE");
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(0);
      expect(logUnexpectedError).toHaveBeenCalledTimes(1);
    } finally {
      planned.connectorGone = false;
      expectAllScripted();
      clearTokenCache();
      await deleteTestWorkspace(db, t.ws.id);
    }
  });

  it("records, in the audit entry of a draft edit, that the finalised letter was unlocked and its waiting SharePoint filing closed", async () => {
    const { t, draft } = await withSharePoint("agreements-sp-edit");
    try {
      await finaliseGeneratedDocument(t.ctx, { documentId: draft.generatedDocumentId });
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toHaveLength(1);
      // The finalise entry says a SharePoint filing was queued.
      const finalised = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.ws.id, action: "DOCUMENT_FINALISED", resourceId: draft.generatedDocumentId } });
      expect(finalised.after).toMatchObject({ sharePointFilingQueued: true });
      expect(finalised.summary).toContain("SharePoint");
      await updateAgreementDraft(t.ctx, { ...t.draftInput, agreementId: draft.agreementId });
      const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.ws.id, action: "SERVICE_AGREEMENT_UPDATED", resourceId: draft.agreementId }, orderBy: { at: "desc" } });
      expect(entry.after).toMatchObject({ letterUnlocked: true, sharePointFilingsClosed: 1 });
      expect(await letterRows(t.ws.id, draft.generatedDocumentId)).toMatchObject([{ status: "COMPLETED", resolutionNote: expect.stringContaining("reopened") }]);
    } finally {
      expectAllScripted();
      clearTokenCache();
      await deleteTestWorkspace(db, t.ws.id);
    }
  });
});
