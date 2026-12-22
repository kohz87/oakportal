import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { runProposeCompanyStep } from "@/server/automations/actions/records/run-propose-company-step";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { addMember } from "./helpers/add-member";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeVaultUser } from "./helpers/make-vault-user";

// Company values suggested from a completed signing (C review 1, findings 4 and 6). All names and values are made up.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function signing(label: string, fields: { companyField: string; source: string }[], autoApply: "off" | "fill_blank" = "off") {
  const staff = await makeVaultUser(label, []);
  workspaces.push(staff.workspaceId);
  const company = await makeRecordCompany(staff.workspaceId, "ZZ UX TEST " + label + " Pte Ltd");
  const envelope = await db.esigningEnvelope.create({
    data: {
      workspaceId: staff.workspaceId,
      companyId: company.id,
      createdById: staff.userId,
      title: "ZZ UX TEST Share transfer",
      certificateId: generateCertificateId(),
      status: "COMPLETED",
      completedAt: new Date("2026-12-01T04:00:00Z"),
    },
  });
  const made = await claimedRecordStep({
    workspaceId: staff.workspaceId,
    ownerId: staff.userId,
    trigger: "ENVELOPE_COMPLETED",
    subjectId: envelope.id,
    actionType: "PROPOSE_COMPANY_UPDATE",
    config: { fields, autoApply },
  });
  return { staff, company, made };
}

describe("number and yes or no company fields (finding 6)", () => {
  it("are converted before they are checked, and stored converted", async () => {
    const { made } = await signing("typed", [
      { companyField: "company.financialYearEndMonth", source: "const:12" },
      { companyField: "company.isGstRegistered", source: "const:yes" },
    ]);

    const out = await runProposeCompanyStep(made.adapterInput);

    const fields = await db.proposalField.findMany({ where: { proposalId: out.outputRef }, orderBy: { fieldKey: "asc" } });
    expect(fields.map((field) => [field.fieldKey, field.incomingValue])).toEqual([
      ["company.financialYearEndMonth", 12],
      ["company.isGstRegistered", true],
    ]);
  });

  it("add no row when the company already holds the number", async () => {
    const { company, made } = await signing("same-number", [{ companyField: "company.financialYearEndMonth", source: "const:12" }]);
    await db.company.update({ where: { id: company.id }, data: { financialYearEndMonth: 12 } });

    expect((await runProposeCompanyStep(made.adapterInput)).outputKind).toBe("none");
  });
});

describe("an item a person has decided a field on (finding 4)", () => {
  it("is not filled in or settled by a later try", async () => {
    const { staff, company, made } = await signing("decided", [
      { companyField: "company.name", source: "const:ZZ UX TEST New Name Pte Ltd" },
      { companyField: "company.primarySsicCode", source: "const:62010" },
    ], "fill_blank");
    // The first try makes the item and writes nothing (as one that failed before the automatic part does).
    const out = await runProposeCompanyStep({ ...made.adapterInput, config: { ...(made.adapterInput.config as object), autoApply: "off" } });
    const person = await addMember(staff.workspaceId, [["intake", "APPROVE"]]);
    const name = await db.proposalField.findFirstOrThrow({ where: { proposalId: out.outputRef, fieldKey: "company.name" } });
    await decideProposalField(person.ctx, { fieldId: name.id, decision: "ACCEPTED" });

    await runProposeCompanyStep(made.adapterInput);

    expect((await db.proposal.findFirstOrThrow({ where: { id: out.outputRef } })).status).toBe("PENDING");
    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBeNull();
  });
});

describe("a signing whose company is in the recycle bin (C review 2, finding 6)", () => {
  it("needs attention instead of making an item", async () => {
    const { company, made } = await signing("archived", [{ companyField: "company.primarySsicCode", source: "const:62010" }]);
    await db.company.update({ where: { id: company.id }, data: { deletedAt: new Date() } });

    await expect(runProposeCompanyStep(made.adapterInput)).rejects.toThrow("has no company");
  });
});

describe("a blank allowlisted field suggested from a signing, with auto-apply on", () => {
  it("is filled in, and the item is closed as applied", async () => {
    const { company, made } = await signing("fills", [{ companyField: "company.primarySsicCode", source: "const:62010" }], "fill_blank");

    const out = await runProposeCompanyStep(made.adapterInput);

    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("62010");
    expect((await db.proposal.findFirstOrThrow({ where: { id: out.outputRef } })).status).toBe("APPLIED");
  });
});
