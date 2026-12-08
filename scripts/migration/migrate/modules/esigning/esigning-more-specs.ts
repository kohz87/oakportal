import { SOURCE_ESIGNING } from "../../source-map/source-esigning";
import { SOURCE_ESIGNING_MORE } from "../../source-map/source-esigning-more";
import type { TableSpec } from "../../engine/types";
import { queueRules } from "../../rules/queue-rules";
import { shapeSignedCopyRows } from "../../rules/shape-signed-copy-rows";
import { migratedId } from "../../transform/storage-id";

// Signed PDF copies as SIGNED_DOCUMENT artifacts (R16), SharePoint filings (history only) and email deliveries with their
// attempts (history only). Unfinished filings and deliveries cannot be picked up again by any Oakportal job.
export const ESIGNING_MORE_SPECS: TableSpec[] = [
  {
    target: "EsigningIssuedArtifact",
    label: "EsigningIssuedArtifact (signed copies)",
    source: "EsigningEnvelopeDocument",
    map: SOURCE_ESIGNING,
    scope: "tenant",
    shapeRows: shapeSignedCopyRows,
    rules: [
      { to: "id", transform: (_v, row, ctx) => migratedId(ctx.workspaceId, "signed-artifact:" + String(row.id)) },
      { to: "documentId", from: "id" },
      { to: "kind", transform: () => "SIGNED_DOCUMENT" },
      { to: "version", transform: (_v, row) => row._version },
      { to: "rendererVersion", transform: () => 0 },
      { to: "sourceDigests", transform: (_v, row) => ({ original: row.originalHash ?? null, migrated: true }) },
    ],
    files: [{ to: "storedFileId", key: "signedStoragePath", name: "originalFileName", mimeDefault: "application/pdf", required: true, sha256To: "sha256", sizeTo: "byteSize" }],
  },
  {
    target: "EsigningSharePointFiling",
    source: "EsigningSharePointFiling",
    map: SOURCE_ESIGNING_MORE,
    scope: "tenant",
    rules: queueRules("lastError", (status) => status !== "COMPLETED"),
  },
  {
    target: "EsigningEmailDelivery",
    source: "EsigningEmailDelivery",
    map: SOURCE_ESIGNING_MORE,
    scope: "tenant",
    rules: queueRules("lastError"),
  },
  { target: "EsigningEmailDeliveryAttempt", source: "EsigningEmailDeliveryAttempt", map: SOURCE_ESIGNING_MORE, scope: "all" },
];
