import { escapeHtml } from "./escape-html";
import { formatDate } from "@/lib/time/format";
import { isTiptapNode } from "./is-tiptap-node";
import { partialMap } from "./partial-map";
import { renderTemplateBody } from "./render-template-body";
import { templatePageCss } from "./template-page-css";
import { EMPTY_TEMPLATE_DOC } from "./empty-template-doc";
import type { TiptapNode } from "./tiptap-types";

export type RenderTemplateInput = {
  // The tiptap JSON stored on the template (DocumentTemplate.contentJson). Anything else renders empty.
  contentJson: unknown;
  // Nested data from buildSnapshotData (plus flat typed keys such as "meeting.venue"); repeat blocks read the lists.
  data: Record<string, unknown>;
  // Partials by reference name (their contentJson is expanded for {{> name}}).
  partials: readonly { name: string; contentJson: unknown }[];
  // Accepted for the generation pipeline. The letterhead is printed in the running header and footer by
  // htmlToPdf, so it is not drawn in the body here.
  letterhead?: unknown;
};

// A complete HTML document for a template, to be turned into a PDF by htmlToPdf.
export function renderTemplateHtml(input: RenderTemplateInput): string {
  const doc: TiptapNode = isTiptapNode(input.contentJson) ? input.contentJson : EMPTY_TEMPLATE_DOC;
  const data = "today" in input.data ? input.data : { ...input.data, today: formatDate(new Date()) };
  const body = renderTemplateBody(doc, data, partialMap(input.partials), "preview");
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' +
    escapeHtml("Document") +
    "</title><style>" +
    templatePageCss() +
    "</style></head><body><main>" +
    body +
    "</main></body></html>"
  );
}
