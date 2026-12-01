import "./load-test-env";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The real LibreOffice, not a stand-in: skipped when it is not installed.
const hasSoffice = spawnSync("soffice", ["--version"]).status === 0;
const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"],
  ["vault", "CREATE"], ["vault", "READ"], ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"],
];
let workspaceId = "";

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe.skipIf(!hasSoffice)("a Word document with a real PDF", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("gets its PDF from LibreOffice, can be finalised, and can go for e-signing", async () => {
    const staff = await makeVaultUser("wp-real", GRANTS);
    workspaceId = staff.workspaceId;
    const zip = new JSZip();
    zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.file("_rels/.rels", '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file(
      "word/document.xml",
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body><w:p><w:r><w:t xml:space=\"preserve\">Company: </w:t></w:r><w:sdt><w:sdtPr><w:alias w:val=\"Field\"/><w:tag w:val=\"company.name\"/><w:id w:val=\"1\"/></w:sdtPr><w:sdtContent><w:r><w:t>{{company.name}}</w:t></w:r></w:sdtContent></w:sdt></w:p></w:body></w:document>",
    );
    const bytes = await zip.generateAsync({ type: "uint8array" });
    const key = staff.workspaceId + "/templates/oakdoc/real.docx";
    await getStorageProvider().put(key, bytes);
    const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "Real.docx", fileSize: bytes.byteLength, mimeType: MIME, fieldTags: ["company.name"], unsupportedTags: [], storageKey: key, schemaVersion: 1 };
    const template = await db.documentTemplate.create({
      data: { workspaceId, name: "Real letter", content: "<p>x</p>", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], createdById: staff.userId },
    });
    const started = await startGenerationBatch(staff.ctx, { templateIds: [template.id], companyIds: [staff.company.id], masterValues: {} });
    const item = started.items[0]!;
    const result = await renderBatchItem(staff.ctx, { batchId: started.batchId, itemId: item.itemId });
    expect(result.status).toBe("GENERATED");
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
    expect(doc.docxFileId).not.toBeNull();
    expect(doc.pdfFileId).not.toBeNull();
    const pdf = await readStoredFile(staff.ctx, doc.pdfFileId!);
    expect(new TextDecoder().decode(pdf.bytes.slice(0, 5))).toBe("%PDF-");
    // Finalising files the PDF in the vault, then the document can be added to an envelope for signing.
    await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).status).toBe("FINALIZED");
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Real letter" });
    await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: doc.id } });
    expect(await db.esigningEnvelopeDocument.count({ where: { envelopeId } })).toBe(1);
  }, 120_000);
});
