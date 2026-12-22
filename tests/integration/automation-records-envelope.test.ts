import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { runProposeCompanyStep } from "@/server/automations/actions/records/run-propose-company-step";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { makeRecordCompany } from "./helpers/make-record-company";

// PROPOSE_COMPANY_UPDATE: a completed signing suggests company changes as one intake item. All names and values are made up.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const SETTINGS = {
  fields: [
    { companyField: "company.primarySsicCode", source: "const:62010" },
    { companyField: "company.incorporationDate", source: "event:completedAt" },
  ],
  autoApply: "off",
};

// A completed signing for a company (or for none), with a fixed completion time.
async function makeCompletedSigning(workspaceId: string, userId: string, companyId: string | null) {
  const envelope = await db.esigningEnvelope.create({
    data: {
      workspaceId,
      companyId,
      createdById: userId,
      title: "ZZ UX TEST Share transfer",
      certificateId: generateCertificateId(),
      status: "COMPLETED",
      completedAt: new Date("2026-12-01T04:00:00Z"),
    },
  });
  return envelope;
}

function stepFor(workspaceId: string, ownerId: string, envelopeId: string, config: Record<string, unknown>) {
  return claimedRecordStep({
    workspaceId,
    ownerId,
    trigger: "ENVELOPE_COMPLETED",
    subjectId: envelopeId,
    actionType: "PROPOSE_COMPANY_UPDATE",
    config,
  });
}

describe("suggesting company changes from a completed signing", () => {
  it("proposes the company's new values from the settings, as one intake item with the company set", async () => {
    const staff = await makeVaultUser("envelope-company", []);
    workspaces.push(staff.workspaceId);
    const company = await makeRecordCompany(staff.workspaceId, "ZZ UX TEST Signing Co Pte Ltd");
    const envelope = await makeCompletedSigning(staff.workspaceId, staff.userId, company.id);
    const made = await stepFor(staff.workspaceId, staff.userId, envelope.id, SETTINGS);

    const out = await runProposeCompanyStep(made.adapterInput);

    expect(out.outputKind).toBe("proposal");
    const proposal = await db.proposal.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(proposal).toMatchObject({ source: "AUTOMATION", sourceName: made.automationName, sourceRef: envelope.id, companyId: company.id, resource: "companies" });
    const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id }, orderBy: { fieldKey: "asc" } });
    expect(fields.map((field) => [field.fieldKey, field.incomingValue])).toEqual([
      ["company.incorporationDate", "2026-12-01"],
      ["company.primarySsicCode", "62010"],
    ]);
    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBeNull();
  });

  it("makes one item however many times the step runs", async () => {
    const staff = await makeVaultUser("envelope-retry", []);
    workspaces.push(staff.workspaceId);
    const company = await makeRecordCompany(staff.workspaceId, "ZZ UX TEST Retry Signing Pte Ltd");
    const envelope = await makeCompletedSigning(staff.workspaceId, staff.userId, company.id);
    const made = await stepFor(staff.workspaceId, staff.userId, envelope.id, SETTINGS);

    const first = await runProposeCompanyStep(made.adapterInput);
    const second = await runProposeCompanyStep(made.adapterInput);

    expect(second.outputRef).toBe(first.outputRef);
    expect(await db.proposal.count({ where: { workspaceId: staff.workspaceId, sourceRef: envelope.id } })).toBe(1);
    expect(await db.proposalField.count({ where: { proposalId: first.outputRef } })).toBe(2);
  });

  it("needs attention with a plain reason when the signing has no company", async () => {
    const staff = await makeVaultUser("envelope-nocompany", []);
    workspaces.push(staff.workspaceId);
    const envelope = await makeCompletedSigning(staff.workspaceId, staff.userId, null);
    const made = await stepFor(staff.workspaceId, staff.userId, envelope.id, SETTINGS);

    const failure = runProposeCompanyStep(made.adapterInput);
    await expect(failure).rejects.toBeInstanceOf(ValidationError);
    await expect(failure).rejects.toThrow("This signing has no company, so no company change was suggested.");
    expect(await db.proposal.count({ where: { workspaceId: staff.workspaceId, sourceRef: envelope.id } })).toBe(0);
  });

  it("proposes nothing for a value the company already holds", async () => {
    const staff = await makeVaultUser("envelope-same", []);
    workspaces.push(staff.workspaceId);
    const company = await makeRecordCompany(staff.workspaceId, "ZZ UX TEST Same Pte Ltd");
    await db.company.update({ where: { id: company.id }, data: { primarySsicCode: "62010" } });
    const envelope = await makeCompletedSigning(staff.workspaceId, staff.userId, company.id);
    const made = await stepFor(staff.workspaceId, staff.userId, envelope.id, {
      fields: [{ companyField: "company.primarySsicCode", source: "const:62010" }],
      autoApply: "off",
    });

    expect(await runProposeCompanyStep(made.adapterInput)).toEqual({ outputKind: "none", outputRef: envelope.id });
    expect(await db.proposal.count({ where: { workspaceId: staff.workspaceId, sourceRef: envelope.id } })).toBe(0);
  });

  it("refuses a form-answer source, which waits for the Prepare document step", async () => {
    const staff = await makeVaultUser("envelope-answer", []);
    workspaces.push(staff.workspaceId);
    const company = await makeRecordCompany(staff.workspaceId, "ZZ UX TEST Answer Signing Pte Ltd");
    const envelope = await makeCompletedSigning(staff.workspaceId, staff.userId, company.id);
    const made = await stepFor(staff.workspaceId, staff.userId, envelope.id, {
      fields: [{ companyField: "company.primarySsicCode", source: "answer:ssic" }],
      autoApply: "off",
    });

    await expect(runProposeCompanyStep(made.adapterInput)).rejects.toThrow("is not available yet");
  });
});
