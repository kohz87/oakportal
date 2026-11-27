import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";
import { makeSamplePdf } from "../lib/make-sample-pdf";
import { writeFixtureUpload } from "../lib/write-fixture-upload";

// One made-up vault document of Kopi Lane Holdings with its PDF, uploaded by the person of another workspace (fx_user_90).
export async function addFixtureDocument(client: Client, n: number, extra: Record<string, unknown>): Promise<void> {
  const documentId = fxid("doc", n);
  const storageKey = `${TENANT_ID}/companies/${fxid("co", 1)}/documents/${documentId}/original.pdf`;
  const bytes = await makeSamplePdf("Made-up vault document " + n, [["Kopi Lane Holdings Pte. Ltd.", "Made-up sample for testing"]]);
  await writeFixtureUpload(storageKey, bytes);
  await insertRows(client, "documents", [{
    id: documentId, tenantId: TENANT_ID, companyId: fxid("co", 1), uploadedById: fxid("user", 90), documentType: "BIZFILE_PROFILE",
    fileName: `kopi-lane-${n}.pdf`, originalFileName: `kopi-lane-${n}.pdf`, storage_key: storageKey, fileSize: bytes.length,
    mimeType: "application/pdf", extractionStatus: "COMPLETED", extractedAt: NOW, version: 1, source_revision: 0, isLatest: true,
    previousVersionId: null, extractedData: null, createdAt: NOW, updatedAt: NOW, ...extra,
  }]);
}
