import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { complete } from "@/lib/ai/complete";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { uploadFinancialDocuments } from "@/server/vault/financial/upload-financial-documents";
import { addAiConnector } from "./helpers/add-ai-connector";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRealPng } from "./helpers/make-real-png";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));
const completeMock = vi.mocked(complete);

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE" | "APPROVE"][] = [
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["vault", "UPDATE"],
];

let user: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  user = await makeVaultUser("financial-upload", GRANTS);
  await addAiConnector(user.workspaceId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, user.workspaceId);
});

describe("financial upload options", () => {
  it("uploads without AI: the file is filed and nothing is read", async () => {
    completeMock.mockClear();
    const bytes = await makePdfBytes(["Kopi Lane Cafe receipt, total 9.80"]);
    const [result] = await uploadFinancialDocuments(user.ctx, {
      files: [{ name: "Receipt-no-ai.pdf", type: "application/pdf", bytes }],
      companyId: user.company.id,
      aiMode: "NONE",
      mergeIntoOne: false,
    });
    expect(result?.extraction).toBeNull();
    expect(completeMock).not.toHaveBeenCalled();
    const document = await db.document.findFirstOrThrow({ where: { id: result?.documentId } });
    expect(document.companyId).toBe(user.company.id);
    expect(await db.vaultFinancialExtraction.count({ where: { documentId: document.id } })).toBe(0);
  });

  it("on automatic, reads only accounts payable and receivable uploads", async () => {
    completeMock.mockReset();
    completeMock.mockResolvedValue({ text: JSON.stringify({ kind: "RECEIPT", total: "9.80", lines: [] }), model: "openai/gpt-4o-mini" });
    const [contract] = await uploadFinancialDocuments(user.ctx, {
      files: [{ name: "Lease-auto.pdf", type: "application/pdf", bytes: await makePdfBytes(["Made-up lease for Kopi Lane Holdings"]) }],
      companyId: user.company.id,
      category: "CONTRACTS",
      aiMode: "AUTO",
      mergeIntoOne: false,
    });
    expect(contract?.extraction).toBeNull();
    expect(completeMock).not.toHaveBeenCalled();
    const [bill] = await uploadFinancialDocuments(user.ctx, {
      files: [{ name: "Bill-auto.pdf", type: "application/pdf", bytes: await makePdfBytes(["Made-up bill from Harbourline Logistics"]) }],
      companyId: user.company.id,
      category: "ACCOUNTS_PAYABLE",
      aiMode: "AUTO",
      mergeIntoOne: false,
    });
    expect(bill?.extraction?.status).toBe("SUCCEEDED");
  });

  it("merges several images into one PDF document", async () => {
    const [first, second] = [makeRealPng(120, 80), makeRealPng(200, 160)];
    const results = await uploadFinancialDocuments(user.ctx, {
      files: [
        { name: "Pages from the supplier.png", type: "image/png", bytes: first },
        { name: "Second page.png", type: "image/png", bytes: second },
      ],
      companyId: user.company.id,
      aiMode: "NONE",
      mergeIntoOne: true,
    });
    expect(results).toHaveLength(1);
    const document = await db.document.findFirstOrThrow({
      where: { id: results[0]?.documentId },
      include: { file: true },
    });
    expect(document.fileName).toBe("Pages from the supplier merged.pdf");
    expect(document.file.mimeType).toBe("application/pdf");
  });

  it("uploads each file separately when merge is off, and reads each one when AI is on", async () => {
    completeMock.mockReset();
    completeMock.mockResolvedValue({
      text: JSON.stringify({ kind: "RECEIPT", total: "9.80", lines: [] }),
      model: "openai/gpt-4o-mini",
    });
    const results = await uploadFinancialDocuments(user.ctx, {
      files: [
        { name: "Receipt-one.pdf", type: "application/pdf", bytes: await makePdfBytes(["Receipt one, total 9.80"]) },
        { name: "Receipt-two.pdf", type: "application/pdf", bytes: await makePdfBytes(["Receipt two, total 9.80"]) },
      ],
      companyId: user.company.id,
      aiMode: "AI",
      model: "anthropic/made-up-model",
      additionalContext: "Team lunch, paid by card",
      mergeIntoOne: false,
    });
    expect(results).toHaveLength(2);
    expect(results.every((row) => row.extraction?.status === "SUCCEEDED")).toBe(true);
    expect(completeMock).toHaveBeenCalledTimes(2);
    expect(completeMock.mock.calls[0]?.[1].model).toBe("anthropic/made-up-model");
    expect(JSON.stringify(completeMock.mock.calls[0]?.[1].messages)).toContain("Team lunch, paid by card");
  });

  it("refuses a model the connector does not offer before any file is stored", async () => {
    const before = await db.document.count({ where: { workspaceId: user.workspaceId } });
    await expect(
      uploadFinancialDocuments(user.ctx, {
        files: [{ name: "Refused.pdf", type: "application/pdf", bytes: await makePdfBytes(["Refused"]) }],
        companyId: user.company.id,
        aiMode: "AI",
        model: "not/listed",
        mergeIntoOne: false,
      }),
    ).rejects.toThrow(ValidationError);
    expect(await db.document.count({ where: { workspaceId: user.workspaceId } })).toBe(before);
  });

  it("refuses to merge a Word or Excel file with the others", async () => {
    await expect(
      uploadFinancialDocuments(user.ctx, {
        files: [
          { name: "Plan.pdf", type: "application/pdf", bytes: await makePdfBytes(["Plan"]) },
          { name: "Sheet.xlsx", type: "application/octet-stream", bytes: new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]) },
        ],
        companyId: user.company.id,
        aiMode: "NONE",
        mergeIntoOne: true,
      }),
    ).rejects.toThrow(ValidationError);
  });
});
