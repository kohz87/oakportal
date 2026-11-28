import type { Prisma } from "@/generated/prisma/client";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { templateFieldRefs } from "@/lib/templates/template-field-refs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export type PreparedTemplate = {
  contentJson: Prisma.InputJsonObject;
  content: string;
  placeholders: Prisma.InputJsonArray;
};

// What a save stores next to the editor JSON: the sanitized source HTML (tokens kept as written) and the
// field keys the template needs. Both are derived here, never taken from the client.
export function prepareTemplateWrite(doc: TiptapNode): PreparedTemplate {
  return {
    contentJson: toInputJsonObject(doc),
    content: sanitizeTemplateHtml(renderTemplateBody(doc, {}, new Map(), "source")),
    placeholders: templateFieldRefs(doc).map((ref) => ({ type: "field", key: ref.key })),
  };
}
