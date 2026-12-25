import { ValidationError } from "@/lib/errors";
import { escapeHtml } from "./escape-html";
import { formatDate } from "@/lib/time/format";
import { fillSanitisedHtmlTokens } from "./fill-sanitised-html-tokens";
import type { OakDocAgreement } from "./oak-doc/oak-doc-agreement-types";
import { isBlankHtml } from "./is-blank-html";
import { isTiptapNode } from "./is-tiptap-node";
import { partialMap } from "./partial-map";
import { renderTemplateBody } from "./render-template-body";
import { sanitizeTemplateHtml } from "./sanitize-template-html";
import { letterMeta } from "./letter/letter-meta";
import { letterRule } from "./letter/letter-rule";
import { readLetter } from "./letter/read-letter";
import { pageLetterOf } from "./letter/page-letter-of";
import { cellPageCss } from "./block-look/cell-page-css";
import { listPageCss } from "./block-look/list-page-css";
import { tabPageCss } from "@/lib/templates/tabs/tab-page-css";
import { ownMarginsCss } from "./margins/own-margins-css";
import { ownMarginsOf } from "./margins/own-margins-of";
import { templatePageCss } from "./template-page-css";
import { EMPTY_TEMPLATE_DOC } from "./empty-template-doc";
import type { DecideInput } from "./sections/decide-sections";
import { listSections } from "./sections/list-sections";
import type { TiptapNode } from "./tiptap-types";

// Repeat blocks and shared sections are expanded from the editor JSON only; stored HTML cannot supply them.
const STORED_ONLY_BLOCKS = /\{\{\s*(#each|\/each|>|&gt;)/;

export type RenderTemplateInput = {
  // The tiptap JSON stored on the template (DocumentTemplate.contentJson). Anything else renders empty,
  // unless contentHtml is given.
  contentJson: unknown;
  // The template's stored HTML (DocumentTemplate.content). Used only when contentJson has no text, so a template
  // that was saved without editor JSON still prints its text instead of a blank page.
  contentHtml?: string | null;
  // Nested data from buildSnapshotData (plus flat typed keys such as "meeting.venue"); repeat blocks read the lists.
  data: Record<string, unknown>;
  // Partials by reference name (their contentJson is expanded for {{> name}}).
  partials: readonly { name: string; contentJson: unknown }[];
  // The sections a person ticked or unticked. Without it the rules and defaults decide.
  ticks?: Pick<DecideInput, "person" | "batch">;
  // The agreement an engagement letter prints.
  agreement?: OakDocAgreement;
  // A preview: fields without a value show their plain name in the look they print in.
  namesBlanks?: boolean;
  // Accepted for the generation pipeline. The letterhead is printed in the running header and footer by
  // htmlToPdf, so it is not drawn in the body here.
  letterhead?: unknown;
};

// A complete HTML document for a template, to be turned into a PDF by htmlToPdf.
export function renderTemplateHtml(input: RenderTemplateInput): string {
  const doc: TiptapNode = isTiptapNode(input.contentJson) ? input.contentJson : EMPTY_TEMPLATE_DOC;
  const data = "today" in input.data ? input.data : { ...input.data, today: formatDate(new Date()) };
  const partials = partialMap(input.partials);
  const fromJson = renderTemplateBody(doc, data, partials, "preview", input.ticks, input.agreement, input.namesBlanks);
  const stored = input.contentHtml ?? "";
  // The stored HTML of a sectioned template holds every section, so it never stands in when all of them are off.
  const useStored = listSections(doc).length === 0 && isBlankHtml(fromJson) && !isBlankHtml(stored);
  if (useStored && STORED_ONLY_BLOCKS.test(stored)) {
    throw new ValidationError("This template has repeating blocks or shared sections that can only be filled from the template editor. Open it in Setup, save it again, then generate.");
  }
  const body = useStored ? fillSanitisedHtmlTokens(sanitizeTemplateHtml(stored), data) : fromJson;
  const isNow = [doc, ...partials.values()].every((one) => letterRule(readLetter(one)) === "now");
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    letterMeta(body, isNow ? "now" : "kept") +
    "<title>" +
    escapeHtml("Document") +
    "</title><style>" +
    templatePageCss(pageLetterOf(doc) ?? "gelasio") +
    listPageCss(body) +
    cellPageCss(body) +
    tabPageCss(body) +
    ownMarginsCss(ownMarginsOf(doc)) +
    "</style></head><body><main>" +
    body +
    "</main></body></html>"
  );
}
