import { SOURCE_DOCS } from "../../source-map/source-docs";
import type { TableSpec } from "../../engine/types";
import { DERIVED_FILE_RULE, PAGE_IMAGE_RULE } from "../../rules/document-file-rules";
import { shapeDocumentRows } from "../../rules/shape-document-rows";
import { requestTokenRules } from "../../rules/request-token-rules";
import { DOCS_GENERATION_SPECS } from "./docs-generation-specs";
import { DOCS_VAULT_EXTRA_SPECS } from "./docs-vault-extra-specs";

// Document templates, partials, the vault and client requests. Each vault document needs its file; a row without one is skipped.
export const DOCS_SPECS: TableSpec[] = [
  { target: "DocumentTemplate", source: "DocumentTemplate", map: SOURCE_DOCS, scope: "tenant" },
  { target: "TemplatePartial", source: "TemplatePartial", map: SOURCE_DOCS, scope: "tenant" },
  { target: "DocumentTemplatePreset", source: "DocumentTemplatePreset", map: SOURCE_DOCS, scope: "tenant" },
  { target: "DocumentTemplatePresetItem", source: "DocumentTemplatePresetItem", map: SOURCE_DOCS, scope: "all" },
  ...DOCS_GENERATION_SPECS,
  { target: "DocumentSection", source: "DocumentSection", map: SOURCE_DOCS, scope: "all" },
  { target: "DocumentTag", source: "DocumentTag", map: SOURCE_DOCS, scope: "tenant" },
  {
    target: "Document",
    source: "Document",
    map: SOURCE_DOCS,
    scope: "tenant",
    shapeRows: shapeDocumentRows,
    files: [{ to: "fileId", key: "storageKey", name: "originalFileName", mime: "mimeType", mimeDefault: "application/octet-stream", required: true }],
  },
  {
    // D-03: container rows (split documents) are not ported; only child documents with their own row are.
    target: "ProcessingDocument",
    source: "ProcessingDocument",
    map: SOURCE_DOCS,
    scope: "tenant",
    skip: (row) => (row.isContainer === true ? "container row not ported (D-03)" : null),
    drop: ["pageFrom", "pageTo", "rootDocumentId", "isContainer", "parentProcessingDocId"],
  },
  { target: "DocumentPage", source: "DocumentPage", map: SOURCE_DOCS, scope: "tenant", files: [PAGE_IMAGE_RULE] },
  { target: "DocumentDerivedFile", source: "DocumentDerivedFile", map: SOURCE_DOCS, scope: "tenant", files: [DERIVED_FILE_RULE] },
  ...DOCS_VAULT_EXTRA_SPECS,
  // D-10: requests are copied without items and with new tokens; nothing is re-sent.
  { target: "ClientRequest", source: "ClientRequest", map: SOURCE_DOCS, scope: "tenant", rules: requestTokenRules() },
];
