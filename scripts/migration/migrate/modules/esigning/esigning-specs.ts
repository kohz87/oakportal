import { SOURCE_ESIGNING } from "../../source-map/source-esigning";
import type { TableSpec } from "../../engine/types";
import { ENVELOPE_QUEUE_RULES } from "../../rules/envelope-queue-rules";
import { ESIGNING_MORE_SPECS } from "./esigning-more-specs";

// E-signing envelopes. Signing links are not copied: the clear tokens are not known and the encryption key differs,
// so each recipient keeps only the token hash that Oakcloud stored (links work again after a resend).
export const ESIGNING_SPECS: TableSpec[] = [
  { target: "EsigningEnvelope", source: "EsigningEnvelope", map: SOURCE_ESIGNING, scope: "tenant", rules: ENVELOPE_QUEUE_RULES },
  {
    target: "EsigningEnvelopeDocument",
    source: "EsigningEnvelopeDocument",
    map: SOURCE_ESIGNING,
    scope: "tenant",
    rules: [
      { to: "sourceKind", transform: (_v, row) => (row.generatedDocumentId ? "GENERATED" : "UPLOAD") },
      { to: "visibility", transform: () => "EVERYONE" },
    ],
    files: [{ to: "storedFileId", key: "storagePath", name: "originalFileName", mimeDefault: "application/pdf", required: false, when: (row) => !row.generatedDocumentId }],
  },
  {
    target: "EsigningEnvelopeRecipient",
    source: "EsigningEnvelopeRecipient",
    map: SOURCE_ESIGNING,
    scope: "tenant",
    rules: [{ to: "accessTokenEncrypted", transform: () => null }],
  },
  { target: "EsigningEnvelopeEvent", source: "EsigningEnvelopeEvent", map: SOURCE_ESIGNING, scope: "tenant" },
  {
    target: "EsigningIssuedArtifact",
    source: "EsigningIssuedArtifact",
    map: SOURCE_ESIGNING,
    scope: "tenant",
    files: [{ to: "storedFileId", key: "storagePath", name: "storagePath", mimeDefault: "application/pdf", required: true, sha256To: "sha256", sizeTo: "byteSize" }],
  },
  ...ESIGNING_MORE_SPECS,
  { target: "EsigningDocumentFieldDefinition", source: "EsigningDocumentFieldDefinition", map: SOURCE_ESIGNING, scope: "tenant" },
  {
    target: "EsigningDocumentFieldValue",
    source: "EsigningDocumentFieldValue",
    map: SOURCE_ESIGNING,
    scope: "tenant",
    files: [{ to: "signatureFileId", key: "signatureStoragePath", name: "signatureStoragePath", mimeDefault: "image/png", required: false }],
  },
];
