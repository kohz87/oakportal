import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { complete } from "@/lib/ai/complete";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { extractDocument } from "@/server/intake/extraction/extract-document";
import { proposeBizfileForExistingCompany } from "@/server/intake/extraction/propose-bizfile-for-existing-company";
import { loadCreatedCompany } from "@/server/intake/load-created-company";
import { loadCompanyVerification } from "@/server/companies/load-company-verification";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { makeMembership } from "./helpers/make-membership";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspaces } from "./helpers/delete-test-workspaces";

// The AI connector is replaced by a stub: each test decides what the model "says".
vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

const completeMock = vi.mocked(complete);
const TIMEOUT = 120_000;

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE" | "APPROVE"][] = [
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["vault", "UPDATE"],
  ["intake", "CREATE"],
  ["intake", "READ"],
  ["intake", "APPROVE"],
  ["companies", "CREATE"],
  ["companies", "READ"],
  ["companies", "UPDATE"],
];

// Made-up company data only. The ID number in the reply must never reach storage.
const BIZFILE_TEXT = ["ZZ UX TEST BizFile company profile", "Company name: ZZ UX TEST Holdings Pte. Ltd. UEN 209912345Z"];

function newCompanyReply(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    name: "ZZ UX TEST Holdings Pte. Ltd.",
    uen: "209912345Z",
    entityType: "PRIVATE_LIMITED",
    status: "LIVE",
    incorporationDate: "2020-02-29",
    registrationDate: "2020-03-01",
    primarySsicCode: "62011",
    primarySsicDescription: "Example activity",
    registeredAddress: { block: "1", streetName: "Example Road", level: null, unit: null, buildingName: null, postalCode: "123456" },
    directors: [{ name: "ZZ UX TEST Person", idNumber: "S0000000X" }],
    ...overrides,
  });
}

let user: Awaited<ReturnType<typeof makeVaultUser>>;
const extraWorkspaceIds: string[] = [];

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("bizfile-new", GRANTS);
  await db.company.create({
    data: { workspaceId: user.workspaceId, uen: "209912347Z", name: "ZZ UX TEST Existing Pte. Ltd." },
  });
  await db.company.create({
    data: { workspaceId: user.workspaceId, uen: "209912349Z", name: "ZZ UX TEST Same Name Pte. Ltd." },
  });
  await db.company.create({
    data: {
      workspaceId: user.workspaceId,
      uen: "209912346Z",
      name: "ZZ UX TEST Recycled Pte. Ltd.",
      deletedAt: new Date(),
    },
  });
});

afterAll(async () => {
  await deleteTestWorkspaces(db, [user.workspaceId, ...extraWorkspaceIds]);
});

// A signed-in approver in the same workspace with the given grants (not the uploader's role).
async function approverWith(grants: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][]) {
  const role = await makeRole(user.workspaceId, grants);
  const approver = await makeUser({ name: "ZZ UX TEST Approver" });
  await makeMembership(approver.id, user.workspaceId, role.id);
  return personCtx(approver.id, user.workspaceId, role.id);
}

// Uploads a BizFile the way the upload action does for a new company: no company, sub-category BIZFILE.
async function uploadNewBizfile(ctx: typeof user.ctx, name: string, companyId?: string) {
  const bytes = await makePdfBytes(BIZFILE_TEXT);
  const { documentId } = await uploadVaultDocument(ctx, {
    file: { name, type: "application/pdf", bytes },
    ...(companyId ? { companyId } : {}),
    category: "CORPORATE_SECRETARIAL",
    source: "STAFF",
  });
  await updateVaultDocument(ctx, { documentId, name, category: "CORPORATE_SECRETARIAL", subCategory: "BIZFILE" });
  return documentId;
}

describe("BizFile for a new company", () => {
  let firstProposalId = "";
  let firstDocumentId = "";
  let newCompanyId = "";

  it("proposes a new company and creates nothing", { timeout: TIMEOUT }, async () => {
    completeMock.mockResolvedValueOnce({ text: newCompanyReply(), model: "openai/gpt-4o-mini" });
    firstDocumentId = await uploadNewBizfile(user.ctx, "BizFile-new-company.pdf");
    const result = await extractDocument(user.ctx, { documentId: firstDocumentId, newCompany: true });
    if (result.status !== "SUCCEEDED") throw new Error("expected a successful reading");
    firstProposalId = result.proposalId;

    const proposal = await db.proposal.findFirstOrThrow({ where: { id: firstProposalId }, include: { fields: true } });
    expect(proposal.sourceKind).toBe("BIZFILE");
    expect(proposal.companyId).toBeNull();
    expect(proposal.title?.startsWith("New company from BizFile:")).toBe(true);
    expect(proposal.changes).toMatchObject({ dedupeKey: "newCompany:209912345Z" });
    expect(proposal.fields.map((field) => field.fieldKey).sort()).toEqual(
      [
        "newCompany.entityType",
        "newCompany.incorporationDate",
        "newCompany.name",
        "newCompany.primarySsicCode",
        "newCompany.primarySsicDescription",
        "newCompany.registeredAddress",
        "newCompany.registrationDate",
        "newCompany.status",
        "newCompany.uen",
      ].sort(),
    );
    expect(proposal.fields.every((field) => field.decision === "PENDING")).toBe(true);
    expect(await db.company.count({ where: { workspaceId: user.workspaceId, uen: "209912345Z" } })).toBe(0);

    const extraction = await db.documentExtraction.findFirstOrThrow({ where: { documentId: firstDocumentId } });
    expect(JSON.stringify(extraction.extractedFields)).not.toContain("S0000000X");
    const document = await db.document.findFirstOrThrow({ where: { id: firstDocumentId } });
    expect(JSON.stringify(document.extractedData)).not.toContain("S0000000X");

    const audit = await db.auditLog.findFirst({
      where: { workspaceId: user.workspaceId, action: "BIZFILE_EXTRACTED", proposalId: firstProposalId },
    });
    expect(audit).not.toBeNull();
  });

  it("refuses a new-company read without the companies create permission", { timeout: TIMEOUT }, async () => {
    const noCreate = await makeVaultUser("bizfile-no-create", [
      ["vault", "CREATE"],
      ["vault", "READ"],
      ["vault", "UPDATE"],
      ["intake", "CREATE"],
      ["intake", "READ"],
    ]);
    extraWorkspaceIds.push(noCreate.workspaceId);
    const documentId = await uploadNewBizfile(noCreate.ctx, "BizFile-no-create.pdf");
    completeMock.mockClear();
    await expect(extractDocument(noCreate.ctx, { documentId, newCompany: true })).rejects.toThrow(PermissionError);
    expect(completeMock).not.toHaveBeenCalled();
    expect(await db.proposal.count({ where: { workspaceId: noCreate.workspaceId } })).toBe(0);
  });

  it("creates the company with what was read when the item is approved", { timeout: TIMEOUT }, async () => {
    const fields = await db.proposalField.findMany({ where: { proposalId: firstProposalId } });
    const outcome = await acceptAndApplyProposal(user.ctx, { proposalId: firstProposalId, fieldIds: fields.map((field) => field.id) });
    expect(outcome.outcome).toBe("APPLIED");

    const company = await db.company.findFirstOrThrow({ where: { workspaceId: user.workspaceId, uen: "209912345Z" } });
    newCompanyId = company.id;
    expect(company.name).toBe("ZZ UX TEST Holdings Pte. Ltd.");
    expect(company.entityType).toBe("PRIVATE_LIMITED");
    expect(company.status).toBe("LIVE");
    expect(company.incorporationDate?.toISOString().slice(0, 10)).toBe("2020-02-29");
    expect(company.primarySsicCode).toBe("62011");
    expect(company.primarySsicDescription).toBe("Example activity");
    const address = await db.companyAddress.findFirst({
      where: { companyId: company.id, addressType: "REGISTERED_OFFICE", isCurrent: true },
    });
    expect(address?.streetName).toBe("Example Road");
    expect(address?.postalCode).toBe("123456");
    expect(await db.auditLog.count({ where: { workspaceId: user.workspaceId, action: "COMPANY_CREATED", resourceId: company.id } })).toBe(1);
  });

  it("refuses to create the company while the name or UEN is rejected", { timeout: TIMEOUT }, async () => {
    completeMock.mockResolvedValueOnce({ text: newCompanyReply({ name: "ZZ UX TEST Refused Pte. Ltd.", uen: "209912344Z" }), model: "openai/gpt-4o-mini" });
    const documentId = await uploadNewBizfile(user.ctx, "BizFile-refused.pdf");
    const result = await extractDocument(user.ctx, { documentId, newCompany: true });
    if (result.status !== "SUCCEEDED") throw new Error("expected a successful reading");
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });
    const uenField = fields.find((field) => field.fieldKey === "newCompany.uen");
    if (!uenField) throw new Error("expected a UEN field");
    await decideProposalField(user.ctx, { fieldId: uenField.id, decision: "REJECTED" });

    await expect(acceptAndApplyProposal(user.ctx, { proposalId: result.proposalId, fieldIds: fields.map((field) => field.id) })).rejects.toThrow(
      "Accept the company name and UEN to create the company.",
    );
    expect(await db.company.count({ where: { workspaceId: user.workspaceId, uen: "209912344Z" } })).toBe(0);
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: result.proposalId } });
    expect(proposal.status).toBe("PENDING");
  });

  it("files the BizFile under the new company after approval", { timeout: TIMEOUT }, async () => {
    const document = await db.document.findFirstOrThrow({ where: { id: firstDocumentId } });
    expect(document.companyId).toBe(newCompanyId);
    expect(document.subCategory).toBe("BIZFILE");
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: firstProposalId } });
    expect(proposal.companyId).toBe(newCompanyId);
    const verification = await loadCompanyVerification(user.ctx, { id: newCompanyId, uen: "209912345Z" });
    expect(verification.bizfile).not.toBeNull();
  });

  it("still creates the company when the approver cannot file the BizFile, and leaves the BizFile unfiled", { timeout: TIMEOUT }, async () => {
    const approver = await approverWith([
      ["companies", "CREATE"],
      ["intake", "READ"],
      ["intake", "APPROVE"],
    ]);
    completeMock.mockResolvedValueOnce({ text: newCompanyReply({ name: "ZZ UX TEST Unfiled Pte. Ltd.", uen: "209912343Z" }), model: "openai/gpt-4o-mini" });
    const documentId = await uploadNewBizfile(user.ctx, "BizFile-unfiled.pdf");
    const result = await extractDocument(user.ctx, { documentId, newCompany: true });
    if (result.status !== "SUCCEEDED") throw new Error("expected a successful reading");
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });

    const outcome = await acceptAndApplyProposal(approver, { proposalId: result.proposalId, fieldIds: fields.map((field) => field.id) });
    expect(outcome.outcome).toBe("APPLIED");
    expect(await db.company.count({ where: { workspaceId: user.workspaceId, uen: "209912343Z" } })).toBe(1);
    const document = await db.document.findFirstOrThrow({ where: { id: documentId } });
    expect(document.companyId).toBeNull();
    const created = await loadCreatedCompany(approver, result.proposalId);
    expect(created?.filed).toBe(false);
  });

  it("does not create a duplicate for a UEN that already exists, and keeps the reading", { timeout: TIMEOUT }, async () => {
    completeMock.mockClear();
    completeMock.mockResolvedValueOnce({ text: newCompanyReply({ name: "ZZ UX TEST Existing Pte. Ltd.", uen: "209912347Z" }), model: "openai/gpt-4o-mini" });
    const documentId = await uploadNewBizfile(user.ctx, "BizFile-existing.pdf");
    const before = await db.proposal.count({ where: { workspaceId: user.workspaceId } });
    const result = await extractDocument(user.ctx, { documentId, newCompany: true });
    if (result.status !== "EXISTS") throw new Error("expected the company to exist already");
    const existing = await db.company.findFirstOrThrow({ where: { workspaceId: user.workspaceId, uen: "209912347Z" } });
    expect(result).toEqual({ status: "EXISTS", documentId, companyId: existing.id, companyName: "ZZ UX TEST Existing Pte. Ltd." });
    expect(await db.proposal.count({ where: { workspaceId: user.workspaceId } })).toBe(before);
    expect(await db.company.count({ where: { workspaceId: user.workspaceId, uen: "209912347Z" } })).toBe(1);
    expect(await db.documentExtraction.count({ where: { documentId, status: "SUCCEEDED" } })).toBe(1);
  });

  it("applies the saved reading to the existing company without a second read", { timeout: TIMEOUT }, async () => {
    const existingDocument = await db.document.findFirstOrThrow({
      where: { workspaceId: user.workspaceId, fileName: "BizFile-existing.pdf" },
    });
    const existing = await db.company.findFirstOrThrow({ where: { workspaceId: user.workspaceId, uen: "209912347Z" } });
    const result = await proposeBizfileForExistingCompany(user.ctx, { documentId: existingDocument.id });
    expect(result.companyId).toBe(existing.id);
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: result.proposalId }, include: { fields: true } });
    expect(proposal.companyId).toBe(existing.id);
    expect(proposal.fields.length).toBeGreaterThan(0);
    expect(proposal.fields.every((field) => field.fieldKey.startsWith("company."))).toBe(true);
    const filed = await db.document.findFirstOrThrow({ where: { id: existingDocument.id } });
    expect(filed.companyId).toBe(existing.id);
    expect(completeMock).toHaveBeenCalledTimes(1);
    expect(await db.documentExtraction.count({ where: { documentId: existingDocument.id } })).toBe(1);
  });

  it("refuses to offer a BizFile that was not read, filed under another company, or without vault update", { timeout: TIMEOUT }, async () => {
    const unread = await uploadNewBizfile(user.ctx, "BizFile-unread.pdf");
    await expect(proposeBizfileForExistingCompany(user.ctx, { documentId: unread })).rejects.toThrow(ValidationError);

    completeMock.mockResolvedValueOnce({ text: newCompanyReply({ name: "ZZ UX TEST Existing Pte. Ltd.", uen: "209912347Z" }), model: "openai/gpt-4o-mini" });
    const filedElsewhere = await uploadNewBizfile(user.ctx, "BizFile-filed-elsewhere.pdf");
    await extractDocument(user.ctx, { documentId: filedElsewhere, newCompany: true });
    await updateVaultDocument(user.ctx, { documentId: filedElsewhere, companyId: user.company.id });
    await expect(proposeBizfileForExistingCompany(user.ctx, { documentId: filedElsewhere })).rejects.toThrow(ConflictError);

    const readOnly = await makeVaultUser("bizfile-read-only", [
      ["vault", "CREATE"],
      ["vault", "READ"],
      ["intake", "READ"],
    ]);
    extraWorkspaceIds.push(readOnly.workspaceId);
    await expect(proposeBizfileForExistingCompany(readOnly.ctx, { documentId: unread })).rejects.toThrow(PermissionError);
  });

  it("refuses a UEN in the recycle bin and a name that a live company already has", { timeout: TIMEOUT }, async () => {
    completeMock.mockResolvedValueOnce({ text: newCompanyReply({ name: "ZZ UX TEST Recycled Pte. Ltd.", uen: "209912346Z" }), model: "openai/gpt-4o-mini" });
    const binDocument = await uploadNewBizfile(user.ctx, "BizFile-recycled.pdf");
    const bin = await extractDocument(user.ctx, { documentId: binDocument, newCompany: true });
    if (bin.status !== "FAILED") throw new Error("expected a refusal");
    expect(bin.message).toContain("recycle bin");
    expect(await db.proposal.count({ where: { workspaceId: user.workspaceId, changes: { path: ["dedupeKey"], equals: "newCompany:209912346Z" } } })).toBe(0);

    completeMock.mockResolvedValueOnce({ text: newCompanyReply({ name: "ZZ UX TEST Same Name Pte. Ltd.", uen: "209912340Z" }), model: "openai/gpt-4o-mini" });
    const sameName = await uploadNewBizfile(user.ctx, "BizFile-same-name.pdf");
    const clash = await extractDocument(user.ctx, { documentId: sameName, newCompany: true });
    if (clash.status !== "FAILED") throw new Error("expected a refusal");
    expect(clash.message).toContain("already exists");
  });

  it("does not propose the same new company twice while it waits", { timeout: TIMEOUT }, async () => {
    const reply = newCompanyReply({ name: "ZZ UX TEST Waiting Pte. Ltd.", uen: "209912341Z" });
    completeMock.mockResolvedValueOnce({ text: reply, model: "openai/gpt-4o-mini" });
    const firstUpload = await uploadNewBizfile(user.ctx, "BizFile-waiting-1.pdf");
    const first = await extractDocument(user.ctx, { documentId: firstUpload, newCompany: true });
    if (first.status !== "SUCCEEDED") throw new Error("expected a successful reading");

    completeMock.mockResolvedValueOnce({ text: reply, model: "openai/gpt-4o-mini" });
    const secondUpload = await uploadNewBizfile(user.ctx, "BizFile-waiting-2.pdf");
    const second = await extractDocument(user.ctx, { documentId: secondUpload, newCompany: true });
    expect(second).toEqual({ status: "WAITING", documentId: secondUpload, proposalId: first.proposalId });
    expect(await db.proposal.count({ where: { workspaceId: user.workspaceId, status: "PENDING", changes: { path: ["dedupeKey"], equals: "newCompany:209912341Z" } } })).toBe(1);
  });

  it("fails a read with no company name or UEN and keeps the failure as history", { timeout: TIMEOUT }, async () => {
    completeMock.mockResolvedValueOnce({ text: JSON.stringify({ name: "ZZ UX TEST Holdings Pte. Ltd.", uen: null }), model: "openai/gpt-4o-mini" });
    const documentId = await uploadNewBizfile(user.ctx, "BizFile-no-uen.pdf");
    const result = await extractDocument(user.ctx, { documentId, newCompany: true });
    expect(result).toMatchObject({ status: "FAILED", message: "The BizFile does not show a company name and UEN, so a new company cannot be proposed." });
    const document = await db.document.findFirstOrThrow({ where: { id: documentId } });
    expect(document.extractionStatus).toBe("FAILED");
  });

  it("rejects a BizFile that is already filed, and keeps the old rule for a company-less read", { timeout: TIMEOUT }, async () => {
    const filed = await uploadNewBizfile(user.ctx, "BizFile-already-filed.pdf", user.company.id);
    await expect(extractDocument(user.ctx, { documentId: filed, newCompany: true })).rejects.toThrow(
      "This BizFile is already filed under a company.",
    );
    const companyless = await uploadNewBizfile(user.ctx, "BizFile-companyless.pdf");
    await expect(extractDocument(user.ctx, { documentId: companyless })).rejects.toThrow("Link the BizFile to a company first.");
  });

  it("keeps agent-proposed new-company fields behind their own Accept", { timeout: TIMEOUT }, async () => {
    const proposal = await db.proposal.create({
      data: {
        workspaceId: user.workspaceId,
        source: "AGENT",
        sourceKind: "AGENT",
        sourceName: "ZZ UX TEST Agent",
        resource: "companies",
        title: "ZZ UX TEST agent proposal",
        changes: { op: "createCompany" },
        fields: {
          create: [
            { fieldKey: "newCompany.name", label: "Company name", incomingValue: "ZZ UX TEST Agent Pte. Ltd." },
            { fieldKey: "newCompany.uen", label: "UEN", incomingValue: "209912342Z" },
          ],
        },
      },
      include: { fields: true },
    });
    await expect(
      acceptAndApplyProposal(user.ctx, { proposalId: proposal.id, fieldIds: proposal.fields.map((field) => field.id) }),
    ).rejects.toThrow("Accept or reject each change proposed by an agent yourself");
    expect(await db.company.count({ where: { workspaceId: user.workspaceId, uen: "209912342Z" } })).toBe(0);
  });
});
