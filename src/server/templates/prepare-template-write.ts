import type { Prisma } from "@/generated/prisma/client";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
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
export function prepareTemplateWrite(doc: TiptapNode): PreparedTemplate {
  return {
    contentJson: toInputJsonObject(doc),
    content: sanitizeTemplateHtml(renderTemplateBody(doc, {}, new Map(), "source")),
    placeholders:
      listSections(doc).length === 0
        ? templateFieldRefs(doc).map((ref) => ({ type: "field", key: ref.key }))
        : fieldsBySection(doc).map((use) => ({ type: "field", ...use })),
  };
}
