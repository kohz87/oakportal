import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";
import { makeSamplePdf } from "../lib/make-sample-pdf";
import { writeFixtureUpload } from "../lib/write-fixture-upload";

interface DocumentSeed {
  n: number;
  companyN: number;
  documentType: string;
  fileName: string;
  title: string;
  lines: string[];
}

const DOCUMENTS: DocumentSeed[] = [
  { n: 1, companyN: 1, documentType: "BIZFILE_PROFILE", fileName: "kopi-lane-bizfile-profile.pdf", title: "BizFile company profile (fixture)", lines: ["Kopi Lane Holdings Pte. Ltd.", "UEN 201912345K", "Status: Live", "Made-up sample for testing"] },
  { n: 2, companyN: 2, documentType: "SHARE_REGISTER", fileName: "harbourline-share-register.pdf", title: "Register of members (fixture)", lines: ["Harbourline Logistics Pte. Ltd.", "Mei Ling Tan: 70 percent", "Made-up sample for testing"] },
  { n: 3, companyN: 3, documentType: "ANNUAL_RETURN_RECEIPT", fileName: "tanjong-reef-ar-receipt.pdf", title: "Annual return receipt (fixture)", lines: ["Tanjong Reef Trading Pte. Ltd.", "Receipt no. FX-AR-0003", "Made-up sample for testing"] },
];

/** Three source documents; each PDF is written under .tmp/uploads at the stored key. */
export async function seedDocuments(client: Client): Promise<void> {
  const rows = [];
  for (const d of DOCUMENTS) {
    const companyId = fxid("co", d.companyN);
    const documentId = fxid("doc", d.n);
    const storageKey = `${TENANT_ID}/companies/${companyId}/documents/${documentId}/original.pdf`;
    const bytes = await makeSamplePdf(d.title, [d.lines]);
    await writeFixtureUpload(storageKey, bytes);
    rows.push({
      id: documentId,
      tenantId: TENANT_ID,
      companyId,
      uploadedById: fxid("user", 1),
      documentType: d.documentType,
      fileName: d.fileName,
      originalFileName: d.fileName,
      storage_key: storageKey,
      fileSize: bytes.length,
      mimeType: "application/pdf",
      extractionStatus: "COMPLETED",
      extractedAt: NOW,
      version: 1,
      source_revision: 0,
      isLatest: true,
      createdAt: NOW,
      updatedAt: NOW,
    });
  }
  await insertRows(client, "documents", rows);
}
