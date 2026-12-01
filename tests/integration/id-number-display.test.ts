import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { getAuditEntry } from "@/server/audit-log/get-audit-entry";
import { exportAuditLog } from "@/server/audit-log/export-audit-log";
import { listAuditLog } from "@/server/audit-log/list-audit-log";
import { getDraft } from "@/server/forms/get-draft";
import { getSubmission } from "@/server/forms/get-submission";
import { revealResponseIdNumbers } from "@/server/forms/reveal-response-id-numbers";
import { getFinancialExtraction } from "@/server/vault/financial/get-financial-extraction";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { findVaultSnippets } from "@/server/vault/find-vault-snippets";
import { getVaultDocument } from "@/server/vault/get-vault-document";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { planExtractedReading } from "@/app/(staff)/documents/vault/_lib/plan-extracted-reading";
import { saveExtractedReading } from "@/app/(staff)/documents/vault/_lib/save-extracted-reading";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { makeRole } from "./helpers/make-role";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { versionOf } from "./helpers/version-of";

vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

// ID numbers in imported JSON and text stay as they are in storage and are masked (S••••345D) wherever they are shown.
const RAW = "S8812345D";
const REASON = "Checking identity (KYC)";
const MASKED = "S••••345D";
let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("id-display", [
    ["vault", "CREATE"],
    ["vault", "READ"],
    ["vault", "UPDATE"],
    ["forms", "READ"],
    ["contacts", "UPDATE"],
    ["audit", "READ"],
  ]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

async function formWithResponse() {
  const form = await db.form.create({
    data: { workspaceId: user.workspaceId, title: "Kopi Lane onboarding", slug: "kl-" + Date.now(), publicId: "idd-" + Math.random().toString(36).slice(2, 10) },
  });
  await db.formField.create({ data: { workspaceId: user.workspaceId, formId: form.id, type: "SHORT_TEXT", label: "Director ID", key: "director", position: 1 } });
  const submission = await db.formSubmission.create({
    data: { workspaceId: user.workspaceId, formId: form.id, respondentName: "Mei Ling Tan", answers: { director: "NRIC " + RAW } },
  });
  return { form, submission };
}

describe("form responses", () => {
  it("shows answers masked while storage keeps the original", async () => {
    const { form, submission } = await formWithResponse();
    const view = await getSubmission(user.ctx, { formId: form.id, submissionId: submission.id });
    expect(view.submission.answers).toEqual({ director: "NRIC " + MASKED });
    expect(view.idNumbersMasked).toBe(true);
    expect((await db.formSubmission.findUniqueOrThrow({ where: { id: submission.id } })).answers).toEqual({ director: "NRIC " + RAW });
  });

  it("masks a draft's answers", async () => {
    const { form } = await formWithResponse();
    const draft = await db.formDraft.create({
      data: { workspaceId: user.workspaceId, formId: form.id, answers: { director: RAW }, draftTokenHash: "h-" + Math.random().toString(36).slice(2), draftTokenEncrypted: "x", expiresAt: new Date(Date.now() + 86400000) },
    });
    const view = await getDraft(user.ctx, form.id, draft.id);
    expect(view.draft.answers).toEqual({ director: MASKED });
  });

  it("reveals with the contacts update permission and writes a VIEW audit entry without the number", async () => {
    const { form, submission } = await formWithResponse();
    const shown = await revealResponseIdNumbers(user.ctx, { formId: form.id, submissionId: submission.id, reason: REASON });
    expect(shown).toEqual([{ label: "Director ID", values: ["NRIC " + RAW] }]);
    const entries = await db.auditLog.findMany({ where: { workspaceId: user.workspaceId, action: "VIEW", resource: "forms", resourceId: submission.id } });
    expect(entries).toHaveLength(1);
    expect(JSON.stringify(entries[0])).not.toContain(RAW);
    expect(entries[0].summary).toContain("Reason: " + REASON);
    expect(entries[0].after).toEqual({ answers: 1, reason: REASON });
  });

  it("stores the reason masked when it holds an ID number", async () => {
    const { form, submission } = await formWithResponse();
    await revealResponseIdNumbers(user.ctx, { formId: form.id, submissionId: submission.id, reason: "Checking " + RAW + " for filing" });
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: user.workspaceId, action: "VIEW", resourceId: submission.id } });
    expect(JSON.stringify(entry)).not.toContain(RAW);
  });

  it("refuses a reveal without a valid reason and writes no entry", async () => {
    const { form, submission } = await formWithResponse();
    for (const reason of [undefined, "abcd", "a".repeat(201)]) {
      await expect(revealResponseIdNumbers(user.ctx, { formId: form.id, submissionId: submission.id, reason })).rejects.toBeInstanceOf(ValidationError);
    }
    expect(await db.auditLog.count({ where: { workspaceId: user.workspaceId, action: "VIEW", resourceId: submission.id } })).toBe(0);
  });

  it("refuses a reveal without the permission and writes no entry", async () => {
    const { form, submission } = await formWithResponse();
    const role = await makeRole(user.workspaceId, [["forms", "READ"]]);
    const reader = await makeUser({ name: "Aisha Rahman" });
    await makeMembership(reader.id, user.workspaceId, role.id);
    const ctx = personCtx(reader.id, user.workspaceId, role.id);
    await expect(revealResponseIdNumbers(ctx, { formId: form.id, submissionId: submission.id, reason: REASON })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.auditLog.count({ where: { workspaceId: user.workspaceId, action: "VIEW", resourceId: submission.id } })).toBe(0);
  });
});

describe("audit log", () => {
  it("masks the summary and the snapshots in the list and in one entry, and leaves storage alone", async () => {
    const row = await db.auditLog.create({
      data: {
        workspaceId: user.workspaceId, actorType: "SYSTEM", actorName: "Imported from Oakcloud", channel: "SYSTEM",
        action: "UPDATE", resource: "contacts", summary: "Changed director " + RAW, after: { note: "NRIC " + RAW },
      },
    });
    const entry = await getAuditEntry(user.ctx, { entryId: row.id });
    expect(entry.summary).toBe("Changed director " + MASKED);
    expect(entry.after).toEqual({ note: "NRIC " + MASKED });
    const page = await listAuditLog(user.ctx, { page: 1, pageSize: 50 });
    expect(page.rows.find((r) => r.id === row.id)?.summary).toBe("Changed director " + MASKED);
    expect((await db.auditLog.findUniqueOrThrow({ where: { id: row.id } })).summary).toContain(RAW);
  });
});

async function newDocument(name: string): Promise<string> {
  const result = await uploadVaultDocument(user.ctx, {
    file: { name, type: "application/pdf", bytes: await makePdfBytes(["Made-up bill " + name]) },
    companyId: user.company.id,
    category: "ACCOUNTS_PAYABLE",
    source: "STAFF",
  });
  return result.documentId;
}

function extractedForm(documentId: string, loaded: Record<string, string>, typed: Record<string, string>, stamp: string): FormData {
  const data = new FormData();
  data.set("documentId", documentId);
  data.set("readingUpdatedAt", stamp);
  for (const [key, value] of Object.entries(loaded)) data.set("loaded" + key[0]!.toUpperCase() + key.slice(1), value);
  for (const [key, value] of Object.entries({ ...loaded, ...typed })) data.set(key, value);
  return data;
}

describe("vault Extracted view", () => {
  it("masks the reading and keeps the stored original when the form is saved unchanged or with another field changed", async () => {
    const documentId = await newDocument("Director fee.pdf");
    await updateFinancialExtraction(user.ctx, {
      documentId, expectedUpdatedAt: null, vendorName: "Harbourline Logistics", documentNumber: "HL-1", documentDate: "2026-10-01", total: "100.00",
      lines: [{ description: "Fee for " + RAW, quantity: "1", unitPrice: "100.00", amount: "100.00" }],
    });
    await db.vaultFinancialExtraction.updateMany({ where: { documentId }, data: { vendorName: "Harbourline " + RAW } });
    await db.vaultExtractionLine.updateMany({ where: { extraction: { documentId } }, data: { description: "Fee for " + RAW } });

    const view = (await getFinancialExtraction(user.ctx, { documentId }))!;
    expect(view.vendorName).toBe("Harbourline " + MASKED);
    expect(view.lines[0]!.description).toBe("Fee for " + MASKED);
    const loaded = { vendorName: view.vendorName!, documentNumber: "HL-1", documentDate: "2026-10-01", amount: "100.00" };

    // Saved unchanged: nothing is written.
    expect(await planExtractedReading(user.ctx, documentId, extractedForm(documentId, loaded, {}, view.updatedAt))).toBeNull();

    // Another field changed: the masked vendor is posted back, and the stored original stays.
    const plan = await planExtractedReading(user.ctx, documentId, extractedForm(documentId, loaded, { amount: "120.00" }, view.updatedAt));
    expect(plan).not.toBeNull();
    await saveExtractedReading(user.ctx, plan!);
    const stored = await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } });
    expect(stored.vendorName).toBe("Harbourline " + RAW);
    expect(stored.totalCents).toBe(BigInt(12000));

    // The review form sends the lines back masked: the stored description stays; a line the person typed is kept as typed.
    const stamp = (await versionOf(documentId))!;
    await updateFinancialExtraction(user.ctx, {
      documentId, expectedUpdatedAt: stamp,
      lines: [
        { id: view.lines[0]!.id, description: "Fee for " + MASKED, quantity: "1", unitPrice: "100.00", amount: "100.00" },
        { description: "Courier", quantity: "1", unitPrice: "20.00", amount: "20.00" },
      ],
    });
    const lines = await db.vaultExtractionLine.findMany({ where: { extraction: { documentId } }, orderBy: { position: "asc" } });
    expect(lines.map((l) => l.description)).toEqual(["Fee for " + RAW, "Courier"]);
  });

  it("masks page text and extracted data on the document screen, and search cannot match a raw ID number", async () => {
    const documentId = await newDocument("Passport copy.pdf");
    const doc = await db.document.update({ where: { id: documentId }, data: { extractedData: { holder: { line: "NRIC " + RAW } } } });
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId } });
    await db.documentPage.updateMany({ where: { processingDocumentId: processing.id }, data: { text: "Holder NRIC " + RAW + " Kopi Lane" } });
    const detail = await getVaultDocument(user.ctx, documentId);
    expect(detail.document.extractedData).toEqual({ holder: { line: "NRIC " + MASKED } });
    expect(detail.pages[0]!.text).toBe("Holder NRIC " + MASKED + " Kopi Lane");
    expect(doc.extractedData).toEqual({ holder: { line: "NRIC " + RAW } });
    expect((await findVaultSnippets(user.ctx, [documentId], "Kopi Lane")).get(documentId)?.snippet).toContain(MASKED);
    expect((await findVaultSnippets(user.ctx, [documentId], RAW)).size).toBe(0);
    const found = await listVaultDocuments(user.ctx, { status: "all", q: RAW });
    expect(JSON.stringify(found)).not.toContain(documentId);
  });
});

describe("ID numbers that are not NRIC-shaped", () => {
  const PASSPORT = "K1234567A";
  const PASSPORT_MASKED = "K••••567A";

  it("masks a foreign passport number under identificationNumber in an audit entry, in the list and in the CSV export", async () => {
    const row = await db.auditLog.create({
      data: {
        workspaceId: user.workspaceId, actorType: "SYSTEM", actorName: "Imported from Oakcloud", channel: "SYSTEM",
        action: "UPDATE", resource: "contacts", summary: "Changed the contact",
        before: { fullName: "Mei Ling Tan", identificationNumber: "E7654321" },
        after: { fullName: "Mei Ling Tan", identificationNumber: PASSPORT, validNumber: "ABC123456" },
      },
    });
    const entry = await getAuditEntry(user.ctx, { entryId: row.id });
    expect(entry.after).toEqual({ fullName: "Mei Ling Tan", identificationNumber: PASSPORT_MASKED, validNumber: "ABC123456" });
    expect(entry.before).toEqual({ fullName: "Mei Ling Tan", identificationNumber: "••••" });
    const exported = await exportAuditLog(user.ctx, {});
    const exportedRow = exported.rows.find((r) => r.id === row.id);
    expect(JSON.stringify(exportedRow)).not.toContain(PASSPORT);
    expect(JSON.stringify(await listAuditLog(user.ctx, { page: 1, pageSize: 50 }))).not.toContain(PASSPORT);
    expect(JSON.stringify((await db.auditLog.findUniqueOrThrow({ where: { id: row.id } })).after)).toContain(PASSPORT);
  });

  it("masks a passport number after a label in a vault snippet", async () => {
    const documentId = await newDocument("Passport scan.pdf");
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId } });
    await db.documentPage.updateMany({ where: { processingDocumentId: processing.id }, data: { text: "Holder Mei Ling Tan. Passport No: " + PASSPORT + ". Kopi Lane Holdings" } });
    const snippet = (await findVaultSnippets(user.ctx, [documentId], "Kopi Lane")).get(documentId)?.snippet ?? "";
    expect(snippet).toContain("Passport No: " + PASSPORT_MASKED);
    expect(snippet).not.toContain(PASSPORT);
  });
});

describe("file names with an ID number", () => {
  it("are masked in the vault list and on the document screen, the stored name is kept, a rename keeps the number, and search cannot match it", async () => {
    const documentId = await newDocument("NRIC_" + RAW + ".pdf");
    const listed = await listVaultDocuments(user.ctx, { status: "all" });
    expect(listed.rows.find((r) => r.id === documentId)?.fileName).toBe("NRIC_" + MASKED + ".pdf");
    const detail = await getVaultDocument(user.ctx, documentId);
    expect(detail.document.fileName).toBe("NRIC_" + MASKED + ".pdf");
    expect(detail.document.originalFileName).toBe("NRIC_" + MASKED + ".pdf");
    expect(JSON.stringify(await listVaultDocuments(user.ctx, { status: "all", q: RAW }))).not.toContain(documentId);
    await updateVaultDocument(user.ctx, { documentId, name: "NRIC_" + MASKED + " scan.pdf" });
    expect((await db.document.findUniqueOrThrow({ where: { id: documentId } })).fileName).toBe("NRIC_" + RAW + " scan.pdf");
  });
});

describe("a partial edit of a masked financial value", () => {
  it("puts the stored ID number back around the person's edit, and refuses a token that cannot be mapped", async () => {
    const documentId = await newDocument("Retainer.pdf");
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: null, vendorName: "Tan S1234567D Trading", total: "10.00" });
    await db.vaultFinancialExtraction.updateMany({ where: { documentId }, data: { vendorName: "Tan " + RAW + " Trading" } });
    const stamp = (await versionOf(documentId))!;
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: stamp, vendorName: "Tan " + MASKED + " Trading Pte" });
    expect((await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } })).vendorName).toBe("Tan " + RAW + " Trading Pte");
    const next = (await versionOf(documentId))!;
    await expect(updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: next, vendorName: "Lim G••••567X Trading" })).rejects.toThrow(/Retype the ID number in full/);
  });
});
