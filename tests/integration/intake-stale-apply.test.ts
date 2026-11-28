import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { applyProposal } from "@/server/intake/apply-proposal";
import { buildIdNumberValue } from "@/server/intake/build-id-number-value";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { createContact } from "@/server/contacts/create-contact";
import { updateCompany } from "@/server/companies/update-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["intake", "READ"], ["intake", "APPROVE"], ["companies", "UPDATE"], ["companies", "READ"],
  ["contacts", "CREATE"], ["contacts", "UPDATE"], ["contacts", "READ"],
];

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("intake-stale-apply", GRANTS);
});
afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

async function bizfileItem(companyId: string, name: string, current: string) {
  const proposal = await db.proposal.create({
    data: { workspaceId: user.workspaceId, source: "BIZFILE", sourceKind: "BIZFILE", sourceName: "BizFile", resource: "companies", title: "BizFile", companyId, changes: {} },
  });
  const field = await db.proposalField.create({
    data: { workspaceId: user.workspaceId, proposalId: proposal.id, fieldKey: "company.name", label: "Company name", currentValue: current, incomingValue: name },
  });
  return { proposalId: proposal.id, fieldId: field.id };
}

describe("H6: applying an old intake item", () => {
  it("refuses a field that was changed by hand after the item was made, and says which", async () => {
    const company = await db.company.create({ data: { workspaceId: user.workspaceId, uen: "201900001K", name: "Kopi Lane Holdings Pte. Ltd." } });
    const { proposalId, fieldId } = await bizfileItem(company.id, "Kopi Lane Old Name Pte. Ltd.", "Kopi Lane Holdings Pte. Ltd.");
    await updateCompany(user.ctx, { companyId: company.id, name: "Kopi Lane Group Pte. Ltd." });
    await decideProposalField(user.ctx, { fieldId, decision: "ACCEPTED" });
    await expect(applyProposal(user.ctx, { proposalId })).rejects.toThrow(/Company name/);
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).name).toBe("Kopi Lane Group Pte. Ltd.");
  });

  it("refreshes the shown current value when the item is opened, then applies what the person saw", async () => {
    const company = await db.company.create({ data: { workspaceId: user.workspaceId, uen: "201900002K", name: "Harbourline Logistics Pte. Ltd." } });
    const { proposalId, fieldId } = await bizfileItem(company.id, "Harbourline Freight Pte. Ltd.", "Harbourline Logistics Pte. Ltd.");
    await updateCompany(user.ctx, { companyId: company.id, name: "Harbourline Logistics Holdings Pte. Ltd." });
    const item = await getIntakeItem(user.ctx, { proposalId });
    expect(item?.fields[0]?.currentValue).toBe("Harbourline Logistics Holdings Pte. Ltd.");
    await decideProposalField(user.ctx, { fieldId, decision: "ACCEPTED" });
    await expect(applyProposal(user.ctx, { proposalId })).resolves.toMatchObject({ outcome: "APPLIED" });
    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).name).toBe("Harbourline Freight Pte. Ltd.");
  });
});

describe("M23: NRIC and FIN check letter", () => {
  async function idItem(contactId: string, number: string) {
    const proposal = await db.proposal.create({
      data: { workspaceId: user.workspaceId, source: "FORM", sourceKind: "FORM", sourceName: "Form", resource: "contacts", title: "Form", contactId, changes: {} },
    });
    const field = await db.proposalField.create({
      data: {
        workspaceId: user.workspaceId, proposalId: proposal.id, fieldKey: "contact.idNumber", label: "ID number",
        incomingValue: JSON.parse(JSON.stringify(buildIdNumberValue(number))),
      },
    });
    await decideProposalField(user.ctx, { fieldId: field.id, decision: "ACCEPTED" });
    return proposal.id;
  }
  const contact = async (name: string, identificationType?: "NRIC" | "PASSPORT") =>
    ((await createContact(user.ctx, { contactType: "INDIVIDUAL", fullName: name, identificationType })) as { id: string }).id;

  it("does not guess a type from the first letter when the check letter is wrong", async () => {
    const proposalId = await idItem(await contact("Mei Ling Tan"), "G12345678");
    await expect(applyProposal(user.ctx, { proposalId })).rejects.toThrow(/ID type/);
  });

  it("refuses a mistyped NRIC on a contact typed NRIC", async () => {
    const contactId = await contact("Arun Nair", "NRIC");
    const proposalId = await idItem(contactId, "S1234567A");
    await expect(applyProposal(user.ctx, { proposalId })).rejects.toThrow(/valid NRIC or FIN/);
    expect((await db.contact.findUniqueOrThrow({ where: { id: contactId } })).idNumberEncrypted).toBeNull();
  });
});
