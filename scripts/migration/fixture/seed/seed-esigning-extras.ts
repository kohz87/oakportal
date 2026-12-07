import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";
import { makeSamplePdf } from "../lib/make-sample-pdf";
import { sha256Hex as sha256 } from "../../../../src/server/vault/sha256-hex";
import { writeFixtureUpload } from "../lib/write-fixture-upload";

/**
 * A second envelope document with a signed copy but no issued artifact (R16), SharePoint filings and email deliveries
 * with attempts, some of them unfinished.
 */
export async function seedEsigningExtras(client: Client): Promise<void> {
  const envelopeId = fxid("env", 1);
  const base = `${TENANT_ID}/esigning/${envelopeId}`;
  const originalPath = `${base}/original.pdf`;
  const signedPath = `${base}/signed-second.pdf`;
  const signed = await makeSamplePdf("Schedule of fees, signed (fixture)", [["Kopi Lane Holdings Pte. Ltd.", "Second document, signed copy only (made-up)."]]);
  await writeFixtureUpload(signedPath, signed);

  await insertRows(client, "esigning_envelope_documents", [{
    id: fxid("envdoc", 2), tenantId: TENANT_ID, envelopeId, fileName: "schedule-of-fees.pdf", originalFileName: "schedule-of-fees.pdf",
    storagePath: originalPath, signedStoragePath: signedPath, originalHash: sha256(signed), signedHash: sha256(signed), pageCount: 1, sortOrder: 2,
    fileSize: signed.length, createdAt: NOW, updatedAt: NOW, generated_document_id: null,
  }]);

  const filing = { tenant_id: TENANT_ID, envelope_id: envelopeId, company_id: fxid("co", 1), connector_id: fxid("conn", 2), destination_kind: "INTENDED", routing_reason: "TEMPLATE_ROUTE", template_id: null, template_version: null, config_version: 1, company_name_snapshot: "Kopi Lane Holdings Pte. Ltd.", orphan_drive_id: "drive-fixture-1", orphan_folder_item_id: "folder-orphans", created_at: NOW, updated_at: NOW };
  await insertRows(client, "esigning_sharepoint_filings", [
    { ...filing, id: fxid("spf", 1), envelope_document_id: fxid("envdoc", 1), document_title_snapshot: "Engagement letter (fixture)", status: "PENDING", attempts: 1, available_at: NOW, claimed_at: NOW, lease_expires_at: NOW, claim_token: "fx-claim-0001", uploaded_drive_id: null, uploaded_item_id: null, filed_at: null },
    { ...filing, id: fxid("spf", 2), envelope_document_id: fxid("envdoc", 2), document_title_snapshot: "Schedule of fees (fixture)", status: "COMPLETED", attempts: 1, available_at: NOW, claimed_at: null, lease_expires_at: null, claim_token: null, uploaded_drive_id: "drive-fixture-1", uploaded_item_id: "item-fixture-2", filed_at: NOW },
  ]);

  const delivery = { tenantId: TENANT_ID, envelopeId, audience: "RECIPIENT", availableAt: NOW, claimedAt: null, leaseExpiresAt: null, claimToken: null, createdAt: NOW, updatedAt: NOW };
  await insertRows(client, "esigning_email_deliveries", [
    { ...delivery, id: fxid("eed", 1), recipientId: fxid("rcp", 1), kind: "REMINDER", targetKey: "rcp_01:reminder:1", toEmail: "mei.ling.tan@fixture.example", subject: "Reminder: please sign (fixture)", status: "PENDING", attemptCount: 0, lastAttemptedAt: null, sentAt: null, lastError: null },
    { ...delivery, id: fxid("eed", 2), recipientId: fxid("rcp", 2), kind: "COMPLETION", targetKey: "rcp_02:completion", toEmail: "daniel.ong@fixture.example", subject: "Signed copy (fixture)", status: "SUCCEEDED", attemptCount: 1, lastAttemptedAt: NOW, sentAt: NOW, lastError: null },
  ]);
  await insertRows(client, "esigning_email_delivery_attempts", [{
    id: fxid("eea", 1), deliveryId: fxid("eed", 2), toEmail: "daniel.ong@fixture.example", subject: "Signed copy (fixture)", succeeded: true,
    providerMessageId: "fixture-message-0001", error: null, attemptedAt: NOW,
  }]);
}
