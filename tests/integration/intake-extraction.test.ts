import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { complete } from "@/lib/ai/complete";
import { db } from "@/lib/db/client";
import { AppError, PermissionError, ValidationError } from "@/lib/errors";
import { applyProposal } from "@/server/intake/apply-proposal";
import { approveAgentProposal } from "@/server/intake/approve-agent-proposal";
import { buildIdNumberValue } from "@/server/forms/build-id-number-value";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { extractDocument } from "@/server/intake/extraction/extract-document";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { listIntakeItems } from "@/server/intake/list-intake-items";
import { rejectProposal } from "@/server/intake/reject-proposal";
import { createContact } from "@/server/contacts/create-contact";
import { logCommunication } from "@/server/communication/log-communication";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

// The AI connector is replaced by a stub: each test decides what the model "says".
vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

const completeMock = vi.mocked(complete);

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE" | "APPROVE"][] = [
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["vault", "UPDATE"],
  ["intake", "CREATE"],
  ["intake", "READ"],
  ["intake", "APPROVE"],
  ["companies", "UPDATE"],
  ["companies", "READ"],
  ["communication", "CREATE"],
  ["contacts", "CREATE"],
  ["contacts", "UPDATE"],
];

const BIZFILE_TEXT = [
  "ACRA BizFile company profile",
  "Company name: Kopi Lane Holdings Pte. Ltd. UEN 201812345K",
  "Registered address: Blk 12 Kopi Lane #03-01 Singapore 049483",
];

// The model's answer for the made-up company: a new name and another block number. It also names a director with an ID.
const AI_REPLY = JSON.stringify({
  name: "Kopi Lane Holdings Private Limited",
  uen: "201812345K",
  entityType: "PRIVATE_LIMITED",
  registeredAddress: { block: "14", streetName: "Kopi Lane", level: "03", unit: "01", buildingName: null, postalCode: "049483" },
  directors: [{ name: "Mei Ling Tan", idNumber: "S1234567D" }],
});

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("intake", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

async function uploadBizfile(name: string) {
  const bytes = await makePdfBytes(BIZFILE_TEXT);
  const result = await uploadVaultDocument(user.ctx, {
    file: { name, type: "application/pdf", bytes },
    companyId: user.company.id,
    category: "CORPORATE_SECRETARIAL",
    source: "STAFF",
  });
  return result.documentId;
}

describe("BizFile extraction", () => {
  it("reports NOT_CONFIGURED without writing an extraction row when no AI connector is set up", async () => {
    completeMock.mockRejectedValueOnce(new AppError("No AI connector is set up yet.", "AI_NOT_SET_UP", 422));
    const documentId = await uploadBizfile("BizFile-not-set-up.pdf");
    const result = await extractDocument(user.ctx, { documentId });
    expect(result).toEqual({ status: "NOT_CONFIGURED" });
    expect(await db.documentExtraction.count({ where: { documentId } })).toBe(0);
  });

  it("reports NOT_CONFIGURED with needsDefault when several connectors are on and none is the default", async () => {
    completeMock.mockRejectedValueOnce(new AppError("More than one AI connector is switched on and none is the default.", "AI_NEEDS_DEFAULT", 422));
    const documentId = await uploadBizfile("BizFile-needs-default.pdf");
    expect(await extractDocument(user.ctx, { documentId })).toEqual({ status: "NOT_CONFIGURED", needsDefault: true });
    expect(await db.documentExtraction.count({ where: { documentId } })).toBe(0);
  });

  it("builds a company proposal with one field per changed value and stores no ID number", async () => {
    completeMock.mockResolvedValueOnce({ text: AI_REPLY, model: "openai/gpt-4o-mini" });
    const documentId = await uploadBizfile("BizFile-kopi-lane.pdf");
    const result = await extractDocument(user.ctx, { documentId });
    if (result.status !== "SUCCEEDED") throw new Error("expected a successful extraction");

    const proposal = await db.proposal.findFirstOrThrow({
      where: { id: result.proposalId },
      include: { fields: true },
    });
    expect(proposal.sourceKind).toBe("BIZFILE");
    expect(proposal.companyId).toBe(user.company.id);
    expect(proposal.fields.map((field) => field.fieldKey).sort()).toEqual(["company.name", "company.registeredAddress"]);
    expect(proposal.fields.every((field) => field.decision === "PENDING")).toBe(true);

    const extraction = await db.documentExtraction.findFirstOrThrow({ where: { documentId } });
    expect(extraction.status).toBe("SUCCEEDED");
    expect(JSON.stringify(extraction.extractedFields)).not.toContain("S1234567D");
    const document = await db.document.findFirstOrThrow({ where: { id: documentId } });
    expect(document.extractionStatus).toBe("SUCCEEDED");
    expect(JSON.stringify(document.extractedData)).not.toContain("S1234567D");

    const company = await db.company.findFirstOrThrow({ where: { id: user.company.id } });
    expect(company.name).toBe("Kopi Lane Holdings Pte. Ltd.");
    const item = await getIntakeItem(user.ctx, { proposalId: proposal.id });
    expect(item?.fields).toHaveLength(2);
    const list = await listIntakeItems(user.ctx, { kind: "BIZFILE" });
    expect(list.items.some((row) => row.id === proposal.id)).toBe(true);
  });

  it("applies only the accepted field and refuses to apply while a field is still open", async () => {
    completeMock.mockResolvedValueOnce({ text: AI_REPLY, model: "openai/gpt-4o-mini" });
    const documentId = await uploadBizfile("BizFile-apply.pdf");
    const result = await extractDocument(user.ctx, { documentId });
    if (result.status !== "SUCCEEDED") throw new Error("expected a successful extraction");
    const proposalId = result.proposalId;
    const fields = await db.proposalField.findMany({ where: { proposalId } });
    const nameField = fields.find((field) => field.fieldKey === "company.name");
    const addressField = fields.find((field) => field.fieldKey === "company.registeredAddress");
    if (!nameField || !addressField) throw new Error("expected both fields");

    await expect(applyProposal(user.ctx, { proposalId })).rejects.toThrow(ValidationError);

    await decideProposalField(user.ctx, { fieldId: nameField.id, decision: "ACCEPTED" });
    await decideProposalField(user.ctx, { fieldId: addressField.id, decision: "REJECTED" });
    const applied = await applyProposal(user.ctx, { proposalId });
    expect(applied.outcome).toBe("APPLIED");
    expect(applied.applied).toBe(1);

    const company = await db.company.findFirstOrThrow({ where: { id: user.company.id } });
    expect(company.name).toBe("Kopi Lane Holdings Private Limited");
    const address = await db.companyAddress.findFirst({
      where: { companyId: user.company.id, addressType: "REGISTERED_OFFICE", isCurrent: true },
    });
    expect(address?.block).not.toBe("14");
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(proposal.status).toBe("APPLIED");
    await expect(decideProposalField(user.ctx, { fieldId: addressField.id, decision: "ACCEPTED" })).rejects.toThrow(/already decided/);
  });

  it("records a failure, with no proposal, when the reply is not BizFile data", async () => {
    completeMock.mockResolvedValueOnce({ text: "I cannot read this file.", model: "openai/gpt-4o-mini" });
    const documentId = await uploadBizfile("BizFile-bad-reply.pdf");
    const result = await extractDocument(user.ctx, { documentId });
    expect(result.status).toBe("FAILED");
    expect(await db.proposal.count({ where: { sourceRef: documentId } })).toBe(0);
    const extraction = await db.documentExtraction.findFirstOrThrow({ where: { documentId } });
    expect(extraction.status).toBe("FAILED");
  });

  it("refuses to decide intake items without the approve permission", async () => {
    const reader = { ...user.ctx, roleId: "not-a-real-role" };
    await expect(listIntakeItems(reader, {})).rejects.toThrow(PermissionError);
  });
});

describe("agent proposals in the inbox", () => {
  it("can be rejected, but not approved when no applier writes their resource", async () => {
    const proposal = await db.proposal.create({
      data: {
        workspaceId: user.workspaceId,
        source: "AGENT",
        sourceName: "Test agent",
        resource: "calendar",
        changes: { name: "Public holiday" },
        title: "Calendar change",
      },
    });
    await expect(approveAgentProposal(user.ctx, { proposalId: proposal.id })).rejects.toThrow(/cannot be applied/);
    await rejectProposal(user.ctx, { proposalId: proposal.id });
    const after = await db.proposal.findFirstOrThrow({ where: { id: proposal.id } });
    expect(after.status).toBe("REJECTED");
  });
});

describe("address, communication and contact changes", () => {
  it("applies an accepted registered address and leaves the rejected name alone", async () => {
    completeMock.mockResolvedValueOnce({ text: AI_REPLY, model: "openai/gpt-4o-mini" });
    const documentId = await uploadBizfile("BizFile-address.pdf");
    const result = await extractDocument(user.ctx, { documentId });
    if (result.status !== "SUCCEEDED") throw new Error("expected a successful extraction");
    const fields = await db.proposalField.findMany({ where: { proposalId: result.proposalId } });
    const nameField = fields.find((field) => field.fieldKey === "company.name");
    const addressField = fields.find((field) => field.fieldKey === "company.registeredAddress");
    if (!addressField) throw new Error("expected an address field");
    const nameBefore = (await db.company.findFirstOrThrow({ where: { id: user.company.id } })).name;

    if (nameField) await decideProposalField(user.ctx, { fieldId: nameField.id, decision: "REJECTED" });
    await decideProposalField(user.ctx, { fieldId: addressField.id, decision: "ACCEPTED" });
    const applied = await applyProposal(user.ctx, { proposalId: result.proposalId });
    expect(applied).toMatchObject({ outcome: "APPLIED", applied: 1 });

    const address = await db.companyAddress.findFirst({
      where: { companyId: user.company.id, addressType: "REGISTERED_OFFICE", isCurrent: true },
    });
    expect(address?.block).toBe("14");
    expect(address?.postalCode).toBe("049483");
    expect((await db.company.findFirstOrThrow({ where: { id: user.company.id } })).name).toBe(nameBefore);
  });

  it("logs the communication when a person approves an agent's draft", async () => {
    const agentCtx = { ...user.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Test agent" };
    const draft = await logCommunication(agentCtx, {
      companyId: user.company.id,
      channel: "EMAIL_CHANNEL",
      direction: "OUTBOUND",
      subject: "Renewal reminder",
      body: "Dear client, the annual return is due next month.",
      toEmails: [],
      sentAt: new Date("2026-11-20T02:00:00Z"),
    });
    const proposalId = (draft as { proposalId: string }).proposalId;
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(proposal).toMatchObject({ resource: "communication", status: "PENDING" });

    const before = await db.communication.count({ where: { companyId: user.company.id } });
    await approveAgentProposal(user.ctx, { proposalId });
    expect(await db.communication.count({ where: { companyId: user.company.id } })).toBe(before + 1);
    const row = await db.communication.findFirstOrThrow({ where: { companyId: user.company.id, subject: "Renewal reminder" } });
    expect(row.direction).toBe("OUTBOUND");
    const approved = await db.proposal.findFirstOrThrow({ where: { id: proposalId } });
    expect(approved.status).toBe("APPROVED");
  });

  it("applies an accepted ID number as an encrypted value and keeps the clear number out of the records", async () => {
    const created = await createContact(user.ctx, { contactType: "INDIVIDUAL", fullName: "Mei Ling Tan" });
    const contactId = (created as { id: string }).id;
    const proposal = await db.proposal.create({
      data: {
        workspaceId: user.workspaceId,
        source: "FORM",
        sourceKind: "FORM",
        sourceName: "Client onboarding form",
        resource: "contacts",
        title: "Form answers: Mei Ling Tan",
        contactId,
        changes: {},
      },
    });
    const idField = await db.proposalField.create({
      data: {
        workspaceId: user.workspaceId,
        proposalId: proposal.id,
        fieldKey: "contact.idNumber",
        label: "ID number",
        incomingValue: JSON.parse(JSON.stringify(buildIdNumberValue("S1234567D"))),
      },
    });
    const typeField = await db.proposalField.create({
      data: {
        workspaceId: user.workspaceId,
        proposalId: proposal.id,
        fieldKey: "contact.identificationType",
        label: "ID type",
        incomingValue: "NRIC",
      },
    });
    await decideProposalField(user.ctx, { fieldId: idField.id, decision: "ACCEPTED" });
    await decideProposalField(user.ctx, { fieldId: typeField.id, decision: "ACCEPTED" });
    const applied = await applyProposal(user.ctx, { proposalId: proposal.id });
    expect(applied).toMatchObject({ outcome: "APPLIED", applied: 2 });

    const contact = await db.contact.findFirstOrThrow({ where: { id: contactId } });
    expect(contact.identificationType).toBe("NRIC");
    expect(contact.idNumberPrefix).toBe("S");
    expect(contact.idNumberLast4).toBe("567D");
    const storedField = await db.proposalField.findFirstOrThrow({ where: { id: idField.id } });
    const audit = await db.auditLog.findMany({ where: { resourceId: { in: [contactId, proposal.id] } } });
    const trail = JSON.stringify([storedField, audit, await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })]);
    expect(trail).not.toContain("1234567");
  });
});
