import { SOURCE_DOCS_MORE } from "../../source-map/source-docs-more";
import type { TableSpec } from "../../engine/types";
import { shapeExtractionRows } from "../../rules/shape-extraction-rows";

// Vault extras that point at documents: tags on documents, links between documents, duplicate decisions, the state
// history and the latest extraction of each document.
export const DOCS_VAULT_EXTRA_SPECS: TableSpec[] = [
  { target: "ProcessingDocumentTag", source: "ProcessingDocumentTag", map: SOURCE_DOCS_MORE, scope: "all" },
  { target: "DocumentLink", source: "DocumentLink", map: SOURCE_DOCS_MORE, scope: "all" },
  { target: "DuplicateDecision", source: "DuplicateDecision", map: SOURCE_DOCS_MORE, scope: "all" },
  { target: "DocumentStateEvent", source: "DocumentStateEvent", map: SOURCE_DOCS_MORE, scope: "tenant" },
  { target: "DocumentExtraction", source: "DocumentExtraction", map: SOURCE_DOCS_MORE, scope: "all", shapeRows: shapeExtractionRows },
];
