import { neutraliseMarkdownInline } from "./neutralise-markdown-inline";
import { safeMarkdownUrl } from "./safe-markdown-url";

const REFERENCE_DEFINITION = /^ {0,3}\[[^\]]+\]:\s*<?(\S+)/;
const QUOTE_MARKERS = /^( {0,3}(?:> ?)*)/;

// A line outside a fence. A quote marker at the start of the line stays (it is Markdown, not HTML); a link reference
// definition with an address that is not allowed is dropped, because "[x]" elsewhere would still point at it.
export function neutraliseMarkdownLine(line: string): string | null {
  const definition = REFERENCE_DEFINITION.exec(line);
  if (definition && !safeMarkdownUrl(definition[1]!.replace(/>$/, ""))) return null;
  const quote = QUOTE_MARKERS.exec(line)![1]!;
  return quote + neutraliseMarkdownInline(line.slice(quote.length));
}
