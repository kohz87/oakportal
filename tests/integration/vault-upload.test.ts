import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError, NotFoundError, ValidationError } from "@/lib/errors";
import { getVaultDocumentFile } from "@/server/vault/get-vault-document-file";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { sha256Hex } from "@/server/vault/sha256-hex";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { makeZipBytes } from "./helpers/make-zip-bytes";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ["vault", "CREATE"],
  ["vault", "READ"],
];
const WORD_TYPES = '<Types><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
const SHEET_TYPES = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>';
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-vault-"));
  process.env.STORAGE_PATH = storageDir;
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

function file(name: string, bytes: Uint8Array) {
  return { name, type: "application/octet-stream", bytes };
}

describe("uploadVaultDocument", () => {
  it("stores a PDF with its page count, per-page text and file hash", async () => {
    const user = await makeVaultUser("vault-pdf", GRANTS);
    const bytes = await makePdfBytes(["Tenancy agreement for Kopi Lane Holdings", "Page two: the term of two years"]);
    const result = await uploadVaultDocument(user.ctx, {
      file: file("Tenancy agreement 2024.pdf", bytes),
      companyId: user.company.id,
      category: "CONTRACTS",
      source: "STAFF",
    });
    expect(result.duplicateOfId).toBeNull();
    const doc = await db.document.findFirstOrThrow({ where: { id: result.documentId } });
    expect(doc.documentType).toBe("PDF");
    expect(doc.category).toBe("CONTRACTS");
    expect(doc.companyId).toBe(user.company.id);
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: doc.id } });
    expect(processing.pageCount).toBe(2);
    expect(processing.fileHash).toBe(sha256Hex(bytes));
    expect(processing.pipelineStatus).toBe("EXTRACTION_DONE");
    expect(processing.uploadSource).toBe("WEB");
    const pages = await db.documentPage.findMany({ where: { processingDocumentId: processing.id }, orderBy: { pageNumber: "asc" } });
    expect(pages.map((page) => page.text)).toEqual([
      "Tenancy agreement for Kopi Lane Holdings",
      "Page two: the term of two years",
    ]);
  });

  it("counts an image as one page with its pixel size", async () => {
    const user = await makeVaultUser("vault-png", GRANTS);
    const result = await uploadVaultDocument(user.ctx, {
      file: file("Receipt.png", makePngBytes(640, 480)),
      source: "STAFF",
    });
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: result.documentId } });
    expect(processing.pageCount).toBe(1);
    const page = await db.documentPage.findFirstOrThrow({ where: { processingDocumentId: processing.id } });
    expect([page.widthPx, page.heightPx]).toEqual([640, 480]);
  });

  it("accepts DOCX and XLSX by their real contents, whatever the file name says", async () => {
    const user = await makeVaultUser("vault-office", GRANTS);
    const docx = makeZipBytes([
      ["[Content_Types].xml", WORD_TYPES],
      ["word/document.xml", "<w:document/>"],
    ]);
    const xlsx = makeZipBytes([
      ["[Content_Types].xml", SHEET_TYPES],
      ["xl/workbook.xml", "<workbook/>"],
    ]);
    const word = await uploadVaultDocument(user.ctx, { file: file("Minutes.txt", docx), source: "STAFF" });
    const sheet = await uploadVaultDocument(user.ctx, { file: file("Ledger.bin", xlsx), source: "STAFF" });
    expect((await db.document.findFirstOrThrow({ where: { id: word.documentId } })).documentType).toBe("DOCX");
    expect((await db.document.findFirstOrThrow({ where: { id: sheet.documentId } })).documentType).toBe("XLSX");
  });

  it("rejects a plain text file and stores nothing", async () => {
    const user = await makeVaultUser("vault-text", GRANTS);
    const before = await db.storedFile.count({ where: { workspaceId: user.workspaceId } });
    await expect(
      uploadVaultDocument(user.ctx, { file: file("notes.txt", new TextEncoder().encode("hello")), source: "STAFF" }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(before);
  });

  it("rejects a file over 25 MB", async () => {
    const user = await makeVaultUser("vault-big", GRANTS);
    const tooBig = new Uint8Array(25 * 1024 * 1024 + 1);
    await expect(uploadVaultDocument(user.ctx, { file: file("big.pdf", tooBig), source: "STAFF" })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it("keeps a PDF that cannot be read, marked as failed, without page rows", async () => {
    const user = await makeVaultUser("vault-broken", GRANTS);
    const bytes = new TextEncoder().encode("%PDF-1.4 this is not really a pdf");
    const result = await uploadVaultDocument(user.ctx, { file: file("scan.pdf", bytes), source: "STAFF" });
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: result.documentId } });
    expect(processing.pipelineStatus).toBe("FAILED_PERMANENT");
    expect(processing.canRetry).toBe(false);
    expect(processing.pageCount).toBeNull();
    expect(await db.documentPage.count({ where: { processingDocumentId: processing.id } })).toBe(0);
  });

  it("flags a second upload of the same bytes as a suspected duplicate of the first", async () => {
    const user = await makeVaultUser("vault-dup", GRANTS);
    const bytes = makePngBytes(100, 50);
    const first = await uploadVaultDocument(user.ctx, { file: file("Invoice.png", bytes), source: "STAFF" });
    const second = await uploadVaultDocument(user.ctx, { file: file("Invoice copy.png", bytes), source: "STAFF" });
    expect(first.duplicateOfId).toBeNull();
    expect(second.duplicateOfId).toBe(first.documentId);
    const processing = await db.processingDocument.findFirstOrThrow({ where: { documentId: second.documentId } });
    expect(processing.duplicateStatus).toBe("SUSPECTED");
    expect(processing.duplicateOfId).toBe(
      (await db.processingDocument.findFirstOrThrow({ where: { documentId: first.documentId } })).id,
    );
  });

  it("refuses a person without vault create and stores nothing", async () => {
    const user = await makeVaultUser("vault-denied", [["vault", "READ"]]);
    const before = await db.storedFile.count({ where: { workspaceId: user.workspaceId } });
    await expect(
      uploadVaultDocument(user.ctx, { file: file("a.png", makePngBytes(10, 10)), source: "STAFF" }),
    ).rejects.toBeInstanceOf(PermissionError);
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(before);
  });

  it("refuses a company id from another workspace", async () => {
    const user = await makeVaultUser("vault-company", GRANTS);
    const other = await makeVaultUser("vault-company-other", GRANTS);
    await expect(
      uploadVaultDocument(user.ctx, {
        file: file("a.png", makePngBytes(10, 10)),
        companyId: other.company.id,
        source: "STAFF",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("returns the file bytes through getVaultDocumentFile", async () => {
    const user = await makeVaultUser("vault-file", GRANTS);
    const bytes = makePngBytes(20, 20);
    const result = await uploadVaultDocument(user.ctx, { file: file("Scan.png", bytes), source: "STAFF" });
    const { bytes: read, file: stored } = await getVaultDocumentFile(user.ctx, result.documentId);
    expect(stored.mimeType).toBe("image/png");
    expect(Buffer.from(read).equals(Buffer.from(bytes))).toBe(true);
  });
});
