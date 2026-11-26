import { SOURCE_DOCS_MORE } from "../../source-map/source-docs-more";
import type { TableSpec } from "../../engine/types";
import { BATCH_ITEM_RULES } from "../../rules/neutral-batch-item-rules";

// Generated documents with their comments, drafts and generation batches. Comment replies are linked to their parent in a
// second pass (linkCommentParents), because a reply can be read before its parent.
export const DOCS_GENERATION_SPECS: TableSpec[] = [
  { target: "GeneratedDocument", source: "GeneratedDocument", map: SOURCE_DOCS_MORE, scope: "tenant" },
  {
    target: "DocumentComment",
    source: "DocumentComment",
    map: SOURCE_DOCS_MORE,
    scope: "all",
    rules: [{ to: "parentId", transform: () => null }],
  },
  { target: "DocumentDraft", source: "DocumentDraft", map: SOURCE_DOCS_MORE, scope: "all" },
  { target: "DocumentGenerationBatch", source: "DocumentGenerationBatch", map: SOURCE_DOCS_MORE, scope: "tenant" },
  {
    target: "DocumentGenerationBatchItem",
    source: "DocumentGenerationBatchItem",
    map: SOURCE_DOCS_MORE,
    scope: "tenant",
    rules: BATCH_ITEM_RULES,
  },
];
