import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { complete } from "@/lib/ai/complete";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { acceptAllFields } from "@/server/intake/accept-all-fields";
import { applyProposal } from "@/server/intake/apply-proposal";
import { buildIdNumberValue } from "@/server/intake/build-id-number-value";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { extractDocument } from "@/server/intake/extraction/extract-document";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { createContact } from "@/server/contacts/create-contact";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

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
  ["contacts", "CREATE"],
  ["contacts", "UPDATE"],
  ["contacts", "READ"],
];

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("intake-fixes", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

async function makeContact(name: string): Promise<string> {
  const created = await createContact(user.ctx, { contactType: "INDIVIDUAL", fullName: name });
  return (created as { id: string }).id;
}

// A form item with the given fields, linked to nothing unless a contact id is passed.
async function makeFormItem(fields: { fieldKey: string; incomingValue: unknown }[], contactId: string | null = null) {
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
  const rows = [];
  for (const field of fields) {
    rows.push(
      await db.proposalField.create({
        data: {
          workspaceId: user.workspaceId,
          proposalId: proposal.id,
          fieldKey: field.fieldKey,
          label: field.fieldKey,
          incomingValue: field.incomingValue as never,
        },
      }),
    );
  }
  return { proposalId: proposal.id, rows };
}

describe("ID numbers never reach the AI model (B1)", () => {
  it("masks the page text and the staff note before the request is built", async () => {
    completeMock.mockClear();
    completeMock.mockResolvedValueOnce({ text: "not json", model: "stub" });
    const bytes = await makePdfBytes([
      "ACRA BizFile company profile",
      "Company name: Harbourline Logistics Pte. Ltd. UEN 201912345K",
      "Director Mei Ling Tan NRIC S1234567D Passport No: E1234567",
    ]);
    const upload = await uploadVaultDocument(user.ctx, {
      file: { name: "BizFile-harbourline.pdf", type: "application/pdf", bytes },
      companyId: user.company.id,
      category: "CORPORATE_SECRETARIAL",
      source: "STAFF",
    });
    await extractDocument(user.ctx, { documentId: upload.documentId, additionalContext: "Her old FIN is G7654321K" });
    const sent = JSON.stringify(completeMock.mock.calls[0]?.[1]);
    expect(sent).toContain("201912345K");
    for (const secret of ["S1234567D", "E1234567", "G7654321K"]) expect(sent).not.toContain(secret);
    expect(sent).toContain("[ID]");
  });
});

describe("linking before applying (SF1)", () => {
  it("shows that a contact is needed and refuses to apply until the item is linked", async () => {
    const { proposalId, rows } = await makeFormItem([{ fieldKey: "contact.fullName", incomingValue: "Mei Ling Tan" }]);
    const before = await getIntakeItem(user.ctx, { proposalId });
    expect(before).toMatchObject({ needsContact: true, needsCompany: false, contactName: null });
    await decideProposalField(user.ctx, { fieldId: rows[0]!.id, decision: "ACCEPTED" });
    await expect(applyProposal(user.ctx, { proposalId })).rejects.toThrow(/Link this item to a contact/);
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");

    const contactId = await makeContact("Mei Ling Tan");
    await db.proposal.update({ where: { id: proposalId }, data: { contactId } });
    expect((await getIntakeItem(user.ctx, { proposalId }))?.contactName).toBe("Mei Ling Tan");
    await expect(applyProposal(user.ctx, { proposalId })).resolves.toMatchObject({ outcome: "APPLIED" });
  });
});

describe("accept all and decisions (SF5, SF6)", () => {
  it("accepts only undecided fields and leaves a rejected one rejected", async () => {
    const contactId = await makeContact("Kopi Lane Contact");
    const { proposalId, rows } = await makeFormItem(
      [
        { fieldKey: "contact.fullName", incomingValue: "Kopi Lane Contact" },
        { fieldKey: "contact.nationality", incomingValue: "Singaporean" },
        { fieldKey: "contact.fullAddress", incomingValue: "Blk 12 Kopi Lane" },
      ],
      contactId,
    );
    await decideProposalField(user.ctx, { fieldId: rows[2]!.id, decision: "REJECTED" });
    await expect(acceptAllFields(user.ctx, { proposalId })).resolves.toEqual({ accepted: 2 });
    const after = await db.proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
    expect(after.map((field) => field.decision).sort()).toEqual(["ACCEPTED", "ACCEPTED", "REJECTED"]);
  });

  it("refuses decisions and accept all once the item has been applied", async () => {
    const contactId = await makeContact("Harbourline Contact");
    const { proposalId, rows } = await makeFormItem(
      [
        { fieldKey: "contact.nationality", incomingValue: "Singaporean" },
        { fieldKey: "contact.fullAddress", incomingValue: "Blk 14 Kopi Lane" },
      ],
      contactId,
    );
    await decideProposalField(user.ctx, { fieldId: rows[0]!.id, decision: "ACCEPTED" });
    await decideProposalField(user.ctx, { fieldId: rows[1]!.id, decision: "REJECTED" });
    await applyProposal(user.ctx, { proposalId });
    await expect(decideProposalField(user.ctx, { fieldId: rows[1]!.id, decision: "ACCEPTED" })).rejects.toThrow(ConflictError);
    await expect(acceptAllFields(user.ctx, { proposalId })).rejects.toThrow(ConflictError);
  });

  it("reads the decisions after claiming, so an apply that finds an open field releases the claim", async () => {
    const contactId = await makeContact("Open Field Contact");
    const { proposalId, rows } = await makeFormItem([{ fieldKey: "contact.nationality", incomingValue: "Singaporean" }], contactId);
    await expect(applyProposal(user.ctx, { proposalId })).rejects.toThrow(ValidationError);
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposalId } })).status).toBe("PENDING");
    await decideProposalField(user.ctx, { fieldId: rows[0]!.id, decision: "ACCEPTED" });
    await expect(applyProposal(user.ctx, { proposalId })).resolves.toMatchObject({ outcome: "APPLIED" });
  });
});

describe("contact ID number applier (SF7)", () => {
  it("infers the ID type from the number when the contact has none", async () => {
    const contactId = await makeContact("Mei Ling Tan");
    const { proposalId, rows } = await makeFormItem(
      [{ fieldKey: "contact.idNumber", incomingValue: JSON.parse(JSON.stringify(buildIdNumberValue("S1234567D"))) }],
      contactId,
    );
    await decideProposalField(user.ctx, { fieldId: rows[0]!.id, decision: "ACCEPTED" });
    await expect(applyProposal(user.ctx, { proposalId })).resolves.toMatchObject({ outcome: "APPLIED", applied: 1 });
    const contact = await db.contact.findFirstOrThrow({ where: { id: contactId } });
    expect(contact.identificationType).toBe("NRIC");
    expect(contact.idNumberLast4).toBe("567D");
  });

  it("fails the ID number alone when no type can be inferred, and still applies the other change", async () => {
    const contactId = await makeContact("Kopi Lane Passport Holder");
    const { proposalId, rows } = await makeFormItem(
      [
        { fieldKey: "contact.nationality", incomingValue: "Malaysian" },
        { fieldKey: "contact.idNumber", incomingValue: JSON.parse(JSON.stringify(buildIdNumberValue("A12345678"))) },
      ],
      contactId,
    );
    for (const row of rows) await decideProposalField(user.ctx, { fieldId: row.id, decision: "ACCEPTED" });
    const result = await applyProposal(user.ctx, { proposalId });
    expect(result.outcome).toBe("PARTIAL");
    expect(result.failures.join(" ")).toContain("Set the contact's ID type first");
    const contact = await db.contact.findFirstOrThrow({ where: { id: contactId } });
    expect(contact.nationality).toBe("Malaysian");
    expect(contact.identificationType).toBeNull();
  });
});
