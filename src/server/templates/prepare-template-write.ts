import type { Prisma } from "@/generated/prisma/client";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import type { PartialMap } from "@/lib/templates/render-types";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import { tidyLetter } from "@/lib/templates/letter/tidy-letter";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { keepDefinitions } from "@/lib/templates/own-fields/keep-definitions";
import { withDefinitions } from "@/lib/templates/own-fields/with-definitions";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export type PreparedTemplate = {
  contentJson: Prisma.InputJsonObject;
  content: string;
  placeholders: Prisma.InputJsonArray;
};

// What a save stores next to the editor JSON: the sanitized source HTML (tokens kept as written) and the
// field keys the template needs (with the sections that use each, when it has sections). Both are derived here, never taken from the client.
// Give a template's standard clauses to count the fields inside them too, in the section that names the clause.
// before: the stored editor JSON the text was made from, whose rule for fonts and sizes it keeps (letter-rule.ts); without it the text is new.
export function prepareTemplateWrite(given: TiptapNode, clauses: PartialMap = new Map(), before?: unknown): PreparedTemplate {
  const doc = keepDefinitions(stampLetter(tidyLetter(given), before === undefined ? "now" : letterRule(readLetter(before))), clauses);
  return {
    contentJson: toInputJsonObject(doc),
    content: sanitizeTemplateHtml(renderTemplateBody(doc, {}, new Map(), "source"), "now"),
    // Of the fields made in a section of the library only the key is stored: what they are is read from the library each time (load-batch-templates.ts).
    placeholders: withDefinitions(fieldsBySection(doc, clauses).map((use) => ({ type: "field", ...(listSections(doc).length === 0 ? { key: use.key } : use) })), doc, new Map()) as Prisma.InputJsonArray,
  };
}
