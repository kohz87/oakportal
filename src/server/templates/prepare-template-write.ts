import type { Prisma } from "@/generated/prisma/client";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import { expandClauses } from "@/lib/templates/expand-clauses";
import type { PartialMap } from "@/lib/templates/render-types";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import { listSections } from "@/lib/templates/sections/list-sections";
import { templateFieldRefs } from "@/lib/templates/template-field-refs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export type PreparedTemplate = {
  contentJson: Prisma.InputJsonObject;
  content: string;
  placeholders: Prisma.InputJsonArray;
};

// What a save stores next to the editor JSON: the sanitized source HTML (tokens kept as written) and the
// field keys the template needs (with the sections that use each, when it has sections). Both are derived here, never taken from the client.
// Give a template's standard clauses to count the fields inside them too, in the section that names the clause.
export function prepareTemplateWrite(doc: TiptapNode, clauses: PartialMap = new Map()): PreparedTemplate {
  const filled = { ...doc, content: expandClauses(doc.content ?? [], clauses) };
  return {
    contentJson: toInputJsonObject(doc),
    content: sanitizeTemplateHtml(renderTemplateBody(doc, {}, new Map(), "source")),
    placeholders:
      listSections(doc).length === 0
        ? templateFieldRefs(filled).map((ref) => ({ type: "field", key: ref.key }))
        : fieldsBySection(filled).map((use) => ({ type: "field", ...use })),
  };
}
