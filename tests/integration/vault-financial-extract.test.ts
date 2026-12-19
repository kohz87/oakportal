import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { complete } from "@/lib/ai/complete";
import { db } from "@/lib/db/client";
import { AppError, ConflictError, ValidationError } from "@/lib/errors";
import { extractFinancialDocument } from "@/server/vault/financial/extract-financial-document";
import { getFinancialExtraction } from "@/server/vault/financial/get-financial-extraction";
import { NO_TEXT_MESSAGE } from "@/server/vault/financial/financial-constants";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { addAiConnector } from "./helpers/add-ai-connector";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

// The AI provider is replaced by a stub: each test decides what the model "says".
vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));
const completeMock = vi.mocked(complete);

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE" | "APPROVE"][] = [
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["vault", "UPDATE"],
];

// Made-up invoice. Its numbers agree: 37.50 + 40.00 = 77.50, plus tax 6.98 = 84.48.
const INVOICE_TEXT = [
  "TAX INVOICE",
  "Harbourline Logistics Pte. Ltd.",
  "Invoice no: HL-2026-0412   Date: 03 Nov 2026   Due: 17 Nov 2026",
  "Bill to: Kopi Lane Holdings Pte. Ltd. Contact NRIC S1234567D",
  "Pallet hire 3 x 12.50 = 37.50",
  "Fuel surcharge 1 x 40.00 = 40.00",
  "Subtotal 77.50   GST 6.98   Total 84.48 SGD",
];

const CLEAN_REPLY = {
  kind: "INVOICE",
  vendorName: "Harbourline Logistics Pte. Ltd.",
  documentNumber: "HL-2026-0412",
  documentDate: "2026-11-03",
  dueDate: "2026-11-17",
  currency: "SGD",
  subtotal: "77.50",
  tax: "6.98",
  total: "84.48",
  lines: [
    { description: "Pallet hire", quantity: "3", unitPrice: "12.50", amount: "37.50" },
    { description: "Fuel surcharge", quantity: "1", unitPrice: "40.00", amount: "40.00" },
  ],
};

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("financial-extract", GRANTS);
  await addAiConnector(user.workspaceId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

async function uploadInvoice(name: string, pageTexts = INVOICE_TEXT) {
  const result = await uploadVaultDocument(user.ctx, {
    file: { name, type: "application/pdf", bytes: await makePdfBytes(pageTexts) },
    companyId: user.company.id,
    category: "ACCOUNTS_PAYABLE",
    source: "STAFF",
  });
  return result.documentId;
}

function replyWith(body: unknown) {
  return { text: "Here is the reading:\n" + JSON.stringify(body), model: "openai/gpt-4o-mini" };
}

describe("financial extraction", () => {
  it("reports NOT_CONFIGURED and writes no reading when the AI connector is not set up", async () => {
    completeMock.mockRejectedValueOnce(new AppError("No AI connector is set up yet.", "AI_NOT_SET_UP", 422));
    const documentId = await uploadInvoice("Invoice-not-set-up.pdf");
    expect(await extractFinancialDocument(user.ctx, { documentId })).toEqual({ status: "NOT_CONFIGURED" });
    expect(await getFinancialExtraction(user.ctx, { documentId })).toBeNull();
  });

  it("reports NOT_CONFIGURED with needsDefault when several connectors are on and none is the default", async () => {
    completeMock.mockRejectedValueOnce(new AppError("More than one AI connector is switched on and none is the default.", "AI_NEEDS_DEFAULT", 422));
    const documentId = await uploadInvoice("Invoice-needs-default.pdf");
    expect(await extractFinancialDocument(user.ctx, { documentId })).toEqual({ status: "NOT_CONFIGURED", needsDefault: true });
    expect(await getFinancialExtraction(user.ctx, { documentId })).toBeNull();
  });

  it("does not send a scan with no page text to the model", async () => {
    completeMock.mockClear();
    const result = await uploadVaultDocument(user.ctx, {
      file: { name: "Receipt-scan.png", type: "image/png", bytes: makePngBytes(800, 600) },
      companyId: user.company.id,
      source: "STAFF",
    });
    const outcome = await extractFinancialDocument(user.ctx, { documentId: result.documentId });
    expect(outcome).toEqual({ status: "FAILED", documentId: result.documentId, message: NO_TEXT_MESSAGE });
    expect(completeMock).not.toHaveBeenCalled();
  });

  it("masks ID numbers in the text and the staff note, stores cents, and leaves the reading for review", async () => {
    completeMock.mockResolvedValueOnce(replyWith(CLEAN_REPLY));
    const documentId = await uploadInvoice("Invoice-clean.pdf");
    const outcome = await extractFinancialDocument(user.ctx, {
      documentId,
      additionalContext: "Paid by Mei Ling Tan, reference G7654321K",
    });
    expect(outcome).toEqual({ status: "SUCCEEDED", documentId });

    const call = completeMock.mock.calls.at(-1)?.[1];
    expect(call?.purpose).toBe("vault-financial-extraction");
    const sent = JSON.stringify(call?.messages);
    expect(sent).not.toContain("S1234567D");
    expect(sent).not.toContain("G7654321K");
    expect(sent).toContain("[ID]");
    expect(sent).toContain("Harbourline Logistics Pte. Ltd.");

    const view = await getFinancialExtraction(user.ctx, { documentId });
    expect(view?.reviewStatus).toBe("EXTRACTED");
    expect(view?.vendorName).toBe("Harbourline Logistics Pte. Ltd.");
    expect(view?.documentDate).toBe("2026-11-03");
    expect(view?.dueDate).toBe("2026-11-17");
    expect(view?.subtotalCents).toBe("7750");
    expect(view?.taxCents).toBe("698");
    expect(view?.totalCents).toBe("8448");
    expect(view?.flags).toEqual([]);
    expect(view?.lines.map((line) => [line.description, line.quantity, line.amountCents])).toEqual([
      ["Pallet hire", "3", "3750"],
      ["Fuel surcharge", "1", "4000"],
    ]);
    const stored = await db.vaultFinancialExtraction.findFirstOrThrow({ where: { documentId } });
    expect(JSON.stringify(stored, (_key, value: unknown) => (typeof value === "bigint" ? value.toString() : value))).not.toContain("S1234567D");
  });

  it("forwards a model the connector offers and refuses one it does not", async () => {
    completeMock.mockResolvedValueOnce(replyWith(CLEAN_REPLY));
    const documentId = await uploadInvoice("Invoice-model.pdf");
    await extractFinancialDocument(user.ctx, { documentId, model: "anthropic/made-up-model" });
    expect(completeMock.mock.calls.at(-1)?.[1].model).toBe("anthropic/made-up-model");

    const other = await uploadInvoice("Invoice-other-model.pdf");
    await expect(extractFinancialDocument(user.ctx, { documentId: other, model: "not/listed" })).rejects.toThrow(ValidationError);
    expect(await getFinancialExtraction(user.ctx, { documentId: other })).toBeNull();
  });

  it("flags a line amount and a total that do not add up, and keeps the reading", async () => {
    completeMock.mockResolvedValueOnce(
      replyWith({ ...CLEAN_REPLY, total: "90.00", lines: [{ ...CLEAN_REPLY.lines[0], amount: "40.00" }, CLEAN_REPLY.lines[1]] }),
    );
    const documentId = await uploadInvoice("Invoice-flags.pdf");
    await extractFinancialDocument(user.ctx, { documentId });
    const view = await getFinancialExtraction(user.ctx, { documentId });
    expect(view?.flags.map((flag) => flag.code).sort()).toEqual(["LINES_NOT_SUBTOTAL", "LINE_AMOUNT_MISMATCH", "TOTAL_MISMATCH"]);
    expect(view?.flags.find((flag) => flag.code === "TOTAL_MISMATCH")?.differenceCents).toBe("552");
  });

  it("reports FAILED when the reply is not a financial reading, and writes nothing", async () => {
    completeMock.mockResolvedValueOnce({ text: "I cannot read this document.", model: "openai/gpt-4o-mini" });
    const documentId = await uploadInvoice("Invoice-bad-reply.pdf");
    const outcome = await extractFinancialDocument(user.ctx, { documentId });
    expect(outcome.status).toBe("FAILED");
    expect(await getFinancialExtraction(user.ctx, { documentId })).toBeNull();
  });

  it("refuses to read again a document whose reading is approved", async () => {
    completeMock.mockResolvedValueOnce(replyWith(CLEAN_REPLY));
    const documentId = await uploadInvoice("Invoice-approved.pdf");
    await extractFinancialDocument(user.ctx, { documentId });
    await db.vaultFinancialExtraction.updateMany({ where: { documentId }, data: { reviewStatus: "APPROVED" } });
    const callsBefore = completeMock.mock.calls.length;
    await expect(extractFinancialDocument(user.ctx, { documentId })).rejects.toThrow(ConflictError);
    expect(completeMock.mock.calls.length).toBe(callsBefore);
  });
});
