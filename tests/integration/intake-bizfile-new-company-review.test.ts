import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { complete } from "@/lib/ai/complete";
import { db } from "@/lib/db/client";
import { Prisma } from "@/generated/prisma/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { editBizfileCompanyField } from "@/server/intake/edit-bizfile-company-field";
import { extractDocument } from "@/server/intake/extraction/extract-document";
import { proposeBizfileForExistingCompany } from "@/server/intake/extraction/propose-bizfile-for-existing-company";
import { loadCreatedCompany } from "@/server/intake/load-created-company";
import { createCompanyProposalTool } from "@/server/mcp/tools/create-company-proposal";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspaces } from "./helpers/delete-test-workspaces";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

const completeMock = vi.mocked(complete);
const TIMEOUT = 120_000;
const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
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

function reply(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    name: "ZZ UX TEST Edited Pte. Ltd.",
    uen: "209912351Z",
    entityType: null,
    status: "LIVE",
    incorporationDate: "2020-02-29",
    registrationDate: "2020-03-01",
    primarySsicCode: "62011",
    primarySsicDescription: "Example activity",
    registeredAddress: null,
    ...overrides,
  });
}

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("bizfile-new-review", GRANTS);
  await db.company.create({ data: { workspaceId: user.workspaceId, uen: "209912352Z", name: "ZZ UX TEST Existing Two Pte. Ltd." } });
});

afterAll(async () => {
  await deleteTestWorkspaces(db, [user.workspaceId]);
});

async function readNewCompany(name: string, text: string, uen = "209912351Z", subCategory: "BIZFILE" | "ANNUAL_RETURN" = "BIZFILE") {
  const { documentId } = await uploadVaultDocument(user.ctx, {
    file: { name, type: "application/pdf", bytes: await makePdfBytes(["ZZ UX TEST BizFile", "UEN " + uen]) },
    category: "CORPORATE_SECRETARIAL",
    source: "STAFF",
  });
  await updateVaultDocument(user.ctx, { documentId, name, category: "CORPORATE_SECRETARIAL", subCategory });
  completeMock.mockResolvedValueOnce({ text, model: "openai/gpt-4o-mini" });
  const result = await extractDocument(user.ctx, { documentId, newCompany: true });
  return { documentId, result };
}

describe("reviewing a new company read from a BizFile", () => {
  it("lets a detail be corrected before the company is created, and keeps the old value in the audit entry", { timeout: TIMEOUT }, async () => {
    const { documentId, result } = await readNewCompany("BizFile-edit.pdf", reply());
    if (result.status !== "SUCCEEDED") throw new Error("expected a reading");
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });
    const byKey = (key: string) => fields.find((field) => field.fieldKey === key)!;
    await editBizfileCompanyField(user.ctx, { fieldId: byKey("newCompany.status").id, value: "DISSOLVED" });
    await editBizfileCompanyField(user.ctx, { fieldId: byKey("newCompany.incorporationDate").id, value: "2020-03-15" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: user.workspaceId, proposalId: result.proposalId, summary: { startsWith: "Changed" } } });
    expect(JSON.stringify(audit.before)).toContain("LIVE");

    const outcome = await acceptAndApplyProposal(user.ctx, { proposalId: result.proposalId, fieldIds: fields.map((field) => field.id) });
    expect(outcome.outcome).toBe("APPLIED");
    const company = await db.company.findFirstOrThrow({ where: { workspaceId: user.workspaceId, uen: "209912351Z" } });
    expect(company.status).toBe("DISSOLVED");
    expect(company.incorporationDate?.toISOString().slice(0, 10)).toBe("2020-03-15");
    // The registration date read from the BizFile is written too.
    expect(company.registrationDate?.toISOString().slice(0, 10)).toBe("2020-03-01");
    // The approving person owns the new company, as on the Add company form.
    expect(company.ownerUserId).toBe(user.userId);
    // Filing the BizFile under the new company is audited.
    const linked = await db.auditLog.findFirstOrThrow({ where: { workspaceId: user.workspaceId, proposalId: result.proposalId, action: "PROPOSAL_COMPANY_LINKED" } });
    expect(linked.resourceId).toBe(company.id);

    const created = await loadCreatedCompany(user.ctx, result.proposalId);
    expect(created).toEqual({ companyId: company.id, filed: true });
    const document = await db.document.findFirstOrThrow({ where: { id: documentId } });
    expect(document.companyId).toBe(company.id);
  });

  it("refuses a value the company would refuse, the UEN, an agent item and a person who may not approve", { timeout: TIMEOUT }, async () => {
    const { result } = await readNewCompany("BizFile-edit-refused.pdf", reply({ name: "ZZ UX TEST Refused Edit Pte. Ltd.", uen: "209912353Z" }), "209912353Z");
    if (result.status !== "SUCCEEDED") throw new Error("expected a reading");
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });
    const byKey = (key: string) => fields.find((field) => field.fieldKey === key)!;
    await expect(editBizfileCompanyField(user.ctx, { fieldId: byKey("newCompany.status").id, value: "NOT A STATUS" })).rejects.toThrow(ValidationError);
    await expect(editBizfileCompanyField(user.ctx, { fieldId: byKey("newCompany.name").id, value: "" })).rejects.toThrow(ValidationError);
    await expect(editBizfileCompanyField(user.ctx, { fieldId: byKey("newCompany.uen").id, value: "209912359Z" })).rejects.toThrow("cannot be changed here");
    const agent = await db.proposal.create({
      data: {
        workspaceId: user.workspaceId,
        source: "AGENT",
        sourceKind: "AGENT",
        sourceName: "ZZ UX TEST Agent",
        resource: "companies",
        changes: { op: "createCompany" },
        fields: { create: [{ fieldKey: "newCompany.name", label: "Company name", incomingValue: "ZZ UX TEST Agent Two Pte. Ltd." }] },
      },
      include: { fields: true },
    });
    await expect(editBizfileCompanyField(user.ctx, { fieldId: agent.fields[0]!.id, value: "ZZ UX TEST Changed" })).rejects.toThrow(ConflictError);
    const reader = await makeVaultUser("bizfile-new-reader", [["intake", "READ"]]);
    await expect(editBizfileCompanyField(reader.ctx, { fieldId: byKey("newCompany.status").id, value: "LIVE" })).rejects.toThrow(PermissionError);
    await deleteTestWorkspaces(db, [reader.workspaceId]);
  });

  it("refuses an agent proposal for a UEN whose BizFile item is waiting", { timeout: TIMEOUT }, async () => {
    const { result } = await readNewCompany("BizFile-waiting-agent.pdf", reply({ name: "ZZ UX TEST Waiting Agent Pte. Ltd.", uen: "209912354Z" }), "209912354Z");
    if (result.status !== "SUCCEEDED") throw new Error("expected a reading");
    const agent = { ...user.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Score" };
    await expect(
      createCompanyProposalTool.run(agent, { uen: "209912354Z", name: "ZZ UX TEST Waiting Agent Pte. Ltd.", reason: "Second ask." }),
    ).rejects.toThrow(/already waiting in the inbox/);
  });

  it("opens the item already waiting when a saved reading is offered twice, and only offers BizFiles", { timeout: TIMEOUT }, async () => {
    const { documentId, result } = await readNewCompany("BizFile-existing-two.pdf", reply({ name: "ZZ UX TEST Existing Two Pte. Ltd.", uen: "209912352Z" }), "209912352Z");
    expect(result.status).toBe("EXISTS");
    const first = await proposeBizfileForExistingCompany(user.ctx, { documentId });
    const second = await proposeBizfileForExistingCompany(user.ctx, { documentId });
    expect(second).toEqual(first);
    expect(await db.proposal.count({ where: { workspaceId: user.workspaceId, status: "PENDING", sourceRef: documentId } })).toBe(1);

    const other = await readNewCompany("Other-file.pdf", reply({ name: "ZZ UX TEST Existing Two Pte. Ltd.", uen: "209912352Z" }), "209912352Z", "ANNUAL_RETURN");
    expect(other.result.status).toBe("EXISTS");
    await expect(proposeBizfileForExistingCompany(user.ctx, { documentId: other.documentId })).rejects.toThrow(ValidationError);
  });

  it("always shows the entity type, marked as a guess when the BizFile has none, and a corrected name renames the item", { timeout: TIMEOUT }, async () => {
    const { result } = await readNewCompany("BizFile-no-type.pdf", reply({ name: "ZZ UX TEST Misread Pte. Ltd.", uen: "209912355Z", entityType: null, status: null }), "209912355Z");
    if (result.status !== "SUCCEEDED") throw new Error("expected a reading");
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });
    const type = fields.find((field) => field.fieldKey === "newCompany.entityType")!;
    expect(type.incomingValue).toBe("PRIVATE_LIMITED");
    expect(type.label).toBe("Entity type (not on the BizFile; check it)");
    expect(fields.find((field) => field.fieldKey === "newCompany.status")?.label).toBe("Status (not on the BizFile; check it)");
    await editBizfileCompanyField(user.ctx, { fieldId: type.id, value: "EXEMPTED_PRIVATE_LIMITED" });
    await editBizfileCompanyField(user.ctx, { fieldId: fields.find((field) => field.fieldKey === "newCompany.name")!.id, value: "ZZ UX TEST Corrected Pte. Ltd." });
    const edited = await db.proposal.findFirstOrThrow({ where: { id: result.proposalId }, include: { fields: true } });
    expect(edited.title).toBe("New company from BizFile: ZZ UX TEST Corrected Pte. Ltd. (209912355Z)");
    expect(edited.fields.find((field) => field.id === type.id)?.label).toBe("Entity type");

    await acceptAndApplyProposal(user.ctx, { proposalId: result.proposalId, fieldIds: fields.map((field) => field.id) });
    const company = await db.company.findFirstOrThrow({ where: { workspaceId: user.workspaceId, uen: "209912355Z" } });
    expect(company.entityType).toBe("EXEMPTED_PRIVATE_LIMITED");
    expect(company.name).toBe("ZZ UX TEST Corrected Pte. Ltd.");
  });

  it("refills the description from the workspace list when the SSIC code is corrected", { timeout: TIMEOUT }, async () => {
    await db.ssicCode.create({ data: { workspaceId: user.workspaceId, code: "47111", description: "ZZ UX TEST Retail sale" } });
    const { result } = await readNewCompany("BizFile-ssic.pdf", reply({ name: "ZZ UX TEST Ssic Pte. Ltd.", uen: "209912357Z" }), "209912357Z");
    if (result.status !== "SUCCEEDED") throw new Error("expected a reading");
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });
    const byKey = (key: string) => fields.find((field) => field.fieldKey === key)!;
    const description = () => db.proposalField.findFirstOrThrow({ where: { id: byKey("newCompany.primarySsicDescription").id } });
    expect((await description()).incomingValue).toBe("Example activity");
    await editBizfileCompanyField(user.ctx, { fieldId: byKey("newCompany.primarySsicCode").id, value: "47111" });
    expect((await description()).incomingValue).toBe("ZZ UX TEST Retail sale");
    // A code that is not in the list clears the description instead of keeping the old code's.
    await editBizfileCompanyField(user.ctx, { fieldId: byKey("newCompany.primarySsicCode").id, value: "99999" });
    expect((await description()).incomingValue).toBeNull();
  });

  it("keeps an accepted Unassigned owner unassigned; only a missing owner becomes the approver", { timeout: TIMEOUT }, async () => {
    const { result } = await readNewCompany("BizFile-unassigned.pdf", reply({ name: "ZZ UX TEST Unassigned Pte. Ltd.", uen: "209912358Z" }), "209912358Z");
    if (result.status !== "SUCCEEDED") throw new Error("expected a reading");
    await db.proposalField.create({
      data: { workspaceId: user.workspaceId, proposalId: result.proposalId, fieldKey: "newCompany.ownerUserId", label: "Owner", incomingValue: Prisma.JsonNull },
    });
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });
    await acceptAndApplyProposal(user.ctx, { proposalId: result.proposalId, fieldIds: fields.map((field) => field.id) });
    const company = await db.company.findFirstOrThrow({ where: { workspaceId: user.workspaceId, uen: "209912358Z" } });
    expect(company.ownerUserId).toBeNull();
  });
});
