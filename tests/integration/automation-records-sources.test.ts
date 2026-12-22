import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { runProposeCompanyStep } from "@/server/automations/actions/records/run-propose-company-step";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeVaultUser } from "./helpers/make-vault-user";

// Where a suggested company value comes from: what signers typed, a document placeholder, or fixed text compared with the
// company as it is. All names and values are made up.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// A completed signing with one generated document and two signers, each with a "New name" box.
async function makeSigning(label: string, typed: [string, string], placeholders: Record<string, string>) {
  const staff = await makeVaultUser(label, []);
  workspaces.push(staff.workspaceId);
  const { workspaceId, userId } = staff;
  const company = await makeRecordCompany(workspaceId, "ZZ UX TEST Sources Pte Ltd");
  await db.company.update({ where: { id: company.id }, data: { lastAgmDate: new Date("2026-06-30T00:00:00Z") } });
  const envelope = await db.esigningEnvelope.create({
    data: { workspaceId, companyId: company.id, createdById: userId, title: "ZZ UX TEST Resolution", certificateId: generateCertificateId(), status: "COMPLETED", completedAt: new Date("2026-12-01T04:00:00Z") },
  });
  const generated = await db.generatedDocument.create({
    data: { workspaceId, title: "ZZ UX TEST Resolution", content: "<p>ZZ</p>", createdById: userId, placeholderData: placeholders },
  });
  const document = await db.esigningEnvelopeDocument.create({
    data: { workspaceId, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId: generated.id, fileName: "zz.pdf", originalHash: "zz", pageCount: 1, sortOrder: 0, fileSize: 1 },
  });
  for (const [index, value] of typed.entries()) {
    const recipient = await db.esigningEnvelopeRecipient.create({ data: { workspaceId, envelopeId: envelope.id, type: "SIGNER", name: "ZZ UX TEST Signer " + index, colorTag: "#000000" } });
    const field = await db.esigningDocumentFieldDefinition.create({
      data: { workspaceId, envelopeId: envelope.id, documentId: document.id, recipientId: recipient.id, type: "TEXT", pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.3, heightPercent: 0.05, label: "New name", sortOrder: index },
    });
    await db.esigningDocumentFieldValue.create({ data: { workspaceId, fieldDefinitionId: field.id, recipientId: recipient.id, value } });
  }
  const run = (fields: { companyField: string; source: string }[]) =>
    claimedRecordStep({ workspaceId, ownerId: userId, trigger: "ENVELOPE_COMPLETED", subjectId: envelope.id, actionType: "PROPOSE_COMPANY_UPDATE", config: { fields, autoApply: "off" } }).then(
      (made) => runProposeCompanyStep(made.adapterInput),
    );
  return { run };
}

async function rowsOf(proposalId: string) {
  const rows = await db.proposalField.findMany({ where: { proposalId }, orderBy: { fieldKey: "asc" } });
  return rows.map((row) => [row.fieldKey, row.currentValue, row.incomingValue]);
}

describe("company value sources", () => {
  it("takes what the signers typed when they agree, and a document placeholder", async () => {
    const { run } = await makeSigning("au-source-agree", ["ZZ UX TEST Renamed", "ZZ UX TEST Renamed"], { ssic: "62010" });
    const out = await run([
      { companyField: "company.name", source: "envelopeField:New name" },
      { companyField: "company.primarySsicCode", source: "placeholder:ssic" },
    ]);
    expect(await rowsOf(out.outputRef)).toEqual([
      ["company.name", "ZZ UX TEST Sources Pte Ltd", "ZZ UX TEST Renamed"],
      ["company.primarySsicCode", null, "62010"],
    ]);
  });

  it("suggests nothing when the signers typed different things", async () => {
    const { run } = await makeSigning("au-source-differ", ["ZZ UX TEST One", "ZZ UX TEST Two"], {});
    await expect(run([{ companyField: "company.name", source: "envelopeField:New name" }])).rejects.toThrow("do not agree");
  });

  it("compares a field with what the company holds, also outside the BizFile fields", async () => {
    const { run } = await makeSigning("au-source-same", ["", ""], {});
    expect((await run([{ companyField: "company.lastAgmDate", source: "const:2026-06-30" }])).outputKind).toBe("none");
    const changed = await run([{ companyField: "company.lastAgmDate", source: "const:2026-09-30" }]);
    expect(await rowsOf(changed.outputRef)).toEqual([["company.lastAgmDate", "2026-06-30", "2026-09-30"]]);
  });
});
