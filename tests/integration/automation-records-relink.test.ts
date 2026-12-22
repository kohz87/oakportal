import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { loadCurrentValues } from "@/server/forms/load-current-values";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { contactApplier } from "@/server/intake/appliers/contact-applier";
import { loadLiveFieldValues } from "@/server/intake/appliers/load-live-field-values";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { linkProposalRecord } from "@/server/intake/link-proposal-record";
import { addMember } from "./helpers/add-member";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeRecordContact } from "./helpers/make-record-contact";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// A person changes a link an automation made (C reviews 2 and 3, and review 4, findings 1 and 3). All names and values are made up.
vi.mock("@/server/intake/appliers/load-live-field-values", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/intake/appliers/load-live-field-values")>();
  return { loadLiveFieldValues: vi.fn(real.loadLiveFieldValues) };
});

vi.mock("@/server/forms/load-current-values", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/forms/load-current-values")>();
  return { loadCurrentValues: vi.fn(real.loadCurrentValues) };
});

const { setup, stepFor, clearWorkspaces } = recordsStepFixture();
afterAll(clearWorkspaces);

const EMAIL = "zz.relink@example.invalid";
const rows = [
  { fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" },
  { fieldKey: "contact.fullAddress", label: "Contact address", currentValue: null, incomingValue: "1 ZZ UX TEST Road" },
];

async function scene(label: string) {
  const fx = await setup(label);
  const matched = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Matched", email: EMAIL, nationality: null, fullAddress: "2 ZZ UX TEST Lane" });
  const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
  const proposal = await makeFormProposal(fx.workspaceId, response.id, { rows });
  const made = await stepFor(fx, response.id, { autoApply: "fill_blank" });
  const person = await addMember(fx.workspaceId, [["intake", "APPROVE"], ["intake", "READ"], ["contacts", "READ"], ["contacts", "UPDATE"]]);
  return { fx, matched, proposal, made, person };
}

describe("a link changed after the automation filled in a field", () => {
  it("hands the field back with the new record's value, and applies it there", async () => {
    const { fx, matched, proposal, made, person } = await scene("relink-contact");
    await runUpdateRecordsStep(made.adapterInput);
    const other = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Right Person", nationality: "Malaysian" });

    await linkProposalRecord(person.ctx, { proposalId: proposal.id, contactId: other.id });

    const item = await getIntakeItem(person.ctx, { proposalId: proposal.id });
    expect(item?.linkedByAutomation).toBeNull();
    expect(item?.fields.find((field) => field.fieldKey === "contact.nationality")).toMatchObject({ decision: "PENDING", currentValue: "Malaysian", filledByAutomation: false });

    await acceptAndApplyProposal(person.ctx, { proposalId: proposal.id, fieldIds: item!.fields.map((field) => field.id) });

    expect((await db.contact.findFirstOrThrow({ where: { id: other.id } })).nationality).toBe("Singaporean");
    expect((await db.contact.findFirstOrThrow({ where: { id: matched.id } })).nationality).toBe("Singaporean");
    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).status).toBe("APPLIED");
  });
});

describe("a link a person cleared while the step was waiting to retry", () => {
  it("is not set again, and the record is left alone", async () => {
    const { matched, proposal, made, person } = await scene("relink-clear");
    const spy = vi.spyOn(contactApplier, "apply").mockRejectedValueOnce(new Error("ZZ UX TEST try again"));
    await expect(runUpdateRecordsStep(made.adapterInput)).rejects.toThrow("try again");
    spy.mockRestore();
    await linkProposalRecord(person.ctx, { proposalId: proposal.id, contactId: null });

    await runUpdateRecordsStep(made.adapterInput);

    expect((await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).contactId).toBeNull();
    expect((await db.contact.findFirstOrThrow({ where: { id: matched.id } })).nationality).toBeNull();
  });
});

describe("a link changed between the step reading the item and claiming its fields", () => {
  it("writes nothing to the old record and leaves the field for the person", async () => {
    const { fx, matched, proposal, made, person } = await scene("relink-before-claim");
    const other = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Right Person", nationality: "Malaysian" });
    const { loadLiveFieldValues: real } = await vi.importActual<typeof import("@/server/intake/appliers/load-live-field-values")>("@/server/intake/appliers/load-live-field-values");
    vi.mocked(loadLiveFieldValues).mockImplementationOnce(async (...args) => {
      await linkProposalRecord(person.ctx, { proposalId: proposal.id, contactId: other.id });
      return real(...args);
    });

    await runUpdateRecordsStep(made.adapterInput);

    expect((await db.contact.findFirstOrThrow({ where: { id: matched.id } })).nationality).toBeNull();
    const item = await getIntakeItem(person.ctx, { proposalId: proposal.id });
    expect(item?.fields.find((field) => field.fieldKey === "contact.nationality")).toMatchObject({ decision: "PENDING", currentValue: "Malaysian", filledByAutomation: false });
    const changes = (await db.proposal.findFirstOrThrow({ where: { id: proposal.id } })).changes as { autoAppliedFieldIds?: string[]; autoClaim?: unknown };
    expect(changes.autoAppliedFieldIds ?? []).toEqual([]);
    expect(changes.autoClaim).toBeUndefined();
  });
});

// The step takes the company from the contact: the matched contact A is a director of company X, and both have a blank to fill.
async function companyScene(label: string) {
  const fx = await setup(label);
  const matched = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Matched", email: EMAIL, nationality: null });
  const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Matched Co Pte Ltd");
  await db.companyContact.create({ data: { workspaceId: fx.workspaceId, companyId: company.id, contactId: matched.id, relationship: "Director" } });
  const other = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Right Person", nationality: "Malaysian" });
  const response = await fx.addResponse({ respondentEmail: EMAIL, answers: {} });
  const proposal = await makeFormProposal(fx.workspaceId, response.id, {
    rows: [rows[0]!, { fieldKey: "company.primarySsicCode", label: "Main industry code", currentValue: null, incomingValue: "62010" }],
  });
  const made = await stepFor(fx, response.id, { companyFrom: "contact", autoApply: "fill_blank" });
  const person = await addMember(fx.workspaceId, [["intake", "APPROVE"], ["intake", "READ"], ["contacts", "READ"], ["contacts", "UPDATE"], ["companies", "READ"]]);
  const row = (fieldKey: string) => db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id, fieldKey } });
  const industryCode = async () => (await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode;
  const item = () => db.proposal.findFirstOrThrow({ where: { id: proposal.id } });
  return { fx, company, other, proposal, made, person, row, industryCode, item };
}

describe("a contact replaced while the step was waiting to retry, with the company taken from the contact", () => {
  it("does not fill in the company that came from the old contact", async () => {
    const { other, proposal, made, person, industryCode } = await companyScene("relink-company-follows");
    const spy = vi.spyOn(contactApplier, "apply").mockRejectedValueOnce(new Error("ZZ UX TEST try again"));
    await expect(runUpdateRecordsStep(made.adapterInput)).rejects.toThrow("try again");
    spy.mockRestore();
    await linkProposalRecord(person.ctx, { proposalId: proposal.id, contactId: other.id });

    await runUpdateRecordsStep(made.adapterInput);

    expect(await industryCode()).toBeNull();
  });
});

// The step stalls in its contact write until its lease has run out, and a person acts meanwhile. That one write may still land.
function stallInContactWrite(stepRunId: string, act: () => Promise<unknown>) {
  const realApply = contactApplier.apply.bind(contactApplier);
  return vi.spyOn(contactApplier, "apply").mockImplementationOnce(async (...args) => {
    await db.automationStepRun.update({ where: { id: stepRunId }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });
    await act();
    return realApply(...args);
  });
}

describe("a step whose lease ran out during a write, after which a person relinks both sides", () => {
  it("writes nothing more and does not close the item", async () => {
    const { other, proposal, made, person, industryCode, item } = await companyScene("lease-relink");
    const spy = stallInContactWrite(made.adapterInput.claim.stepRunId, () =>
      linkProposalRecord(person.ctx, { proposalId: proposal.id, contactId: other.id, companyId: null }),
    );

    await expect(runUpdateRecordsStep(made.adapterInput)).rejects.toThrow("no longer held");
    spy.mockRestore();

    expect(await industryCode()).toBeNull();
    expect((await item()).status).toBe("PENDING");
    expect(((await item()).changes as { autoAppliedFieldIds?: string[] }).autoAppliedFieldIds ?? []).toEqual([]);
    const view = await getIntakeItem(person.ctx, { proposalId: proposal.id });
    expect(view?.fields.find((field) => field.fieldKey === "contact.nationality")).toMatchObject({ decision: "PENDING", currentValue: "Malaysian", filledByAutomation: false });
  });
});

describe("a step whose lease ran out during a write, after which a person rejects a claimed field", () => {
  it("does not write over the person's choice", async () => {
    const { made, person, row, industryCode, item } = await companyScene("lease-reject");
    const field = await row("company.primarySsicCode");
    const spy = stallInContactWrite(made.adapterInput.claim.stepRunId, () => decideProposalField(person.ctx, { fieldId: field.id, decision: "REJECTED" }));

    await expect(runUpdateRecordsStep(made.adapterInput)).rejects.toThrow("no longer held");
    spy.mockRestore();

    expect(await industryCode()).toBeNull();
    expect((await row("company.primarySsicCode")).decision).toBe("REJECTED");
    expect((await item()).status).toBe("PENDING");
  });
});

describe("a person who decides a field while the step is linking the item", () => {
  it("keeps the item unlinked", async () => {
    const { proposal, made, person } = await scene("decide-while-linking");
    const field = await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id, fieldKey: "contact.fullAddress" } });
    const { loadCurrentValues: real } = await vi.importActual<typeof import("@/server/forms/load-current-values")>("@/server/forms/load-current-values");
    vi.mocked(loadCurrentValues).mockImplementationOnce(async (...args) => {
      await decideProposalField(person.ctx, { fieldId: field.id, decision: "REJECTED" });
      return real(...args);
    });

    await expect(runUpdateRecordsStep(made.adapterInput)).rejects.toThrow("decided");

    const item = await db.proposal.findFirstOrThrow({ where: { id: proposal.id } });
    expect(item.contactId).toBeNull();
    expect((item.changes as { linkedContactByAutomation?: string }).linkedContactByAutomation).toBeUndefined();
  });
});
