import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { getFinancialExtraction } from "@/server/vault/financial/get-financial-extraction";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { getVaultDocument } from "@/server/vault/get-vault-document";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { planExtractedReading } from "@/app/(staff)/documents/vault/_lib/plan-extracted-reading";
import { saveExtractedReading } from "@/app/(staff)/documents/vault/_lib/save-extracted-reading";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { versionOf } from "./helpers/version-of";

vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("extracted-save", [
    ["vault", "CREATE"],
    ["vault", "READ"],
    ["vault", "UPDATE"],
  ]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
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

// What the Extracted form posts: the loaded values and stamp in hidden fields, then what the person typed.
function form(documentId: string, loaded: Record<string, string>, typed: Record<string, string>, stamp: string | null): FormData {
  const data = new FormData();
  data.set("documentId", documentId);
  data.set("readingUpdatedAt", stamp ?? "");
  for (const [key, value] of Object.entries(loaded)) data.set("loaded" + key[0]!.toUpperCase() + key.slice(1), value);
  for (const [key, value] of Object.entries({ ...loaded, ...typed })) data.set(key, value);
  return data;
}

const LOADED = { vendorName: "Harbourline Logistics", documentNumber: "HL-100", documentDate: "2026-10-01", amount: "100.00" };

async function withReading(name: string): Promise<{ documentId: string; stamp: string }> {
  const documentId = await newDocument(name);
  await updateFinancialExtraction(user.ctx, {
    documentId,
    expectedUpdatedAt: null,
    vendorName: LOADED.vendorName,
    documentNumber: LOADED.documentNumber,
    documentDate: LOADED.documentDate,
    total: LOADED.amount,
  });
  return { documentId, stamp: (await versionOf(documentId))! };
}

describe("Extracted tab save", () => {
  it("refuses a stale save when a second person changed the reading after the form loaded (two users)", async () => {
    const { documentId, stamp } = await withReading("Stale.pdf");
    // Person B corrects the total and saves.
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: stamp, total: "120.00" });
    // Person A, still holding the old form, edits the vendor.
    const plan = planExtractedReading(user.ctx, documentId, form(documentId, LOADED, { vendorName: "Harbourline Freight" }, stamp));
    await expect(plan).rejects.toBeInstanceOf(ConflictError);
    await expect(plan).rejects.toThrow(/changed by someone else/);
    const view = await getFinancialExtraction(user.ctx, { documentId });
    expect(view?.totalCents).toBe("12000");
    expect(view?.vendorName).toBe("Harbourline Logistics");
  });

  it("does not touch the reading when only the document type changed, even if the reading moved on", async () => {
    const { documentId, stamp } = await withReading("Category-only.pdf");
    await updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: stamp, total: "130.00" });
    const plan = await planExtractedReading(user.ctx, documentId, form(documentId, LOADED, { category: "ACCOUNTS_RECEIVABLE" }, stamp));
    expect(plan).toBeNull();
    expect((await getFinancialExtraction(user.ctx, { documentId }))?.totalCents).toBe("13000");
  });

  it("saves a fresh edit with the loaded stamp, and treats 1,234.5 and 1234.50 as the same amount", async () => {
    const { documentId, stamp } = await withReading("Fresh.pdf");
    const same = await planExtractedReading(user.ctx, documentId, form(documentId, { ...LOADED, amount: "1234.50" }, { amount: "1,234.5" }, stamp));
    expect(same).toBeNull();
    const plan = await planExtractedReading(user.ctx, documentId, form(documentId, LOADED, { amount: "150.25" }, stamp));
    expect(plan).not.toBeNull();
    await saveExtractedReading(user.ctx, plan!);
    expect((await getFinancialExtraction(user.ctx, { documentId }))?.totalCents).toBe("15025");
  });

  it("has no reading part when the form has no reading section", async () => {
    const documentId = await newDocument("No-section.pdf");
    const data = new FormData();
    data.set("documentId", documentId);
    data.set("vendorName", "Kopi Lane Holdings");
    expect(await planExtractedReading(user.ctx, documentId, data)).toBeNull();
  });

  it("refuses to create a reading for a BizFile", async () => {
    const documentId = await newDocument("BizFile.pdf");
    await db.document.update({ where: { id: documentId }, data: { subCategory: "BIZFILE" } });
    await expect(planExtractedReading(user.ctx, documentId, form(documentId, { vendorName: "", documentNumber: "", documentDate: "", amount: "" }, { vendorName: "Kopi Lane Holdings" }, null))).rejects.toBeInstanceOf(ValidationError);
    await expect(updateFinancialExtraction(user.ctx, { documentId, expectedUpdatedAt: null, vendorName: "Kopi Lane Holdings" })).rejects.toBeInstanceOf(ValidationError);
    expect(await getFinancialExtraction(user.ctx, { documentId })).toBeNull();
  });

  it("refuses a bad amount before anything is written", async () => {
    const { documentId, stamp } = await withReading("Bad-amount.pdf");
    await expect(planExtractedReading(user.ctx, documentId, form(documentId, LOADED, { amount: "abc" }, stamp))).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("updateVaultDocument as a partial update", () => {
  it("leaves the fields that were not sent (name, sub-category, contact links) as they are", async () => {
    const documentId = await newDocument("Partial.pdf");
    const contact = await db.contact.create({ data: { workspaceId: user.workspaceId, fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" } });
    await updateVaultDocument(user.ctx, { documentId, name: "Partial-renamed.pdf", subCategory: "OTHERS_ACCOUNTS_PAYABLE", contactIds: [contact.id] });
    await updateVaultDocument(user.ctx, { documentId, category: "ACCOUNTS_RECEIVABLE" });
    const detail = await getVaultDocument(user.ctx, documentId);
    expect(detail.document.category).toBe("ACCOUNTS_RECEIVABLE");
    expect(detail.document.fileName).toBe("Partial-renamed.pdf");
    expect(detail.document.subCategory).toBe("OTHERS_ACCOUNTS_PAYABLE");
    expect(detail.document.companyId).toBe(user.company.id);
    expect(detail.contacts.map((c) => c.fullName)).toEqual(["Mei Ling Tan"]);
    await updateVaultDocument(user.ctx, { documentId, companyId: null });
    expect((await getVaultDocument(user.ctx, documentId)).document.companyId).toBeNull();
  });
});
