import { Script } from "node:vm";
import { describe, expect, it } from "vitest";
import { isSafeRelationship } from "@/lib/pdf/is-safe-relationship";
import { checkXmlDepth } from "./check-xml-depth";
import { decodeXmlPart } from "./decode-xml-part";
import { decodeXmlText } from "./decode-xml-text";
import { escapeXmlText } from "./escape-xml-text";
import { holdsEmbeddedPage } from "./holds-embedded-page";
import { DOCX_LIMITS } from "./open-docx-zip";
import { readRelationships } from "./read-relationships";

// The largest part the reader lets through, made of whatever hurts a pattern most.
const full = (piece: string, start = "", end = "") => start + piece.repeat(Math.floor((DOCX_LIMITS.xmlPartBytes - start.length - end.length) / piece.length)) + end;
const LIMIT_MS = 15_000;

// Runs it and stops it at the time limit, also in the middle of a pattern: a test's own time limit cannot, as nothing else runs meanwhile. A refusal is a fine answer.
function finishes(run: () => unknown): void {
  const attempt = () => {
    try {
      run();
    } catch (err) {
      if ((err as { name?: string }).name !== "ValidationError") throw err;
    }
  };
  new Script("attempt()").runInNewContext({ attempt }, { timeout: LIMIT_MS });
}
const bytes = (text: string) => new TextEncoder().encode(text);

const PARTS: Record<string, () => string> = {
  "encodings and no end of the declaration": () => full('encoding="a" ', "<?xml "),
  "encodings after the declaration": () => full('encoding="a" ', '<?xml version="1.0"?><a '),
  "declarations": () => full("<?xml "),
  "spaces": () => full(" "),
  "spaces inside the declaration": () => full(" ", '<?xml encoding'),
  "opened tags without an end": () => full("<a"),
  "opened comments without an end": () => full("<!--"),
  "opened comments with one end": () => full("<!--", "", ">"),
  "a name without an end": () => full("a", "<"),
  "prefixes": () => full("<a:"),
  "almost the element": () => full("<w:altChunkk>"),
  "deep nesting": () => full("<a>"),
  "closing tags nobody opened": () => full("<a></b>"),
  "closing tags under a deep pile": () => full("</b>", "<a>".repeat(900)),
  "empty tags": () => full("<a/>"),
  "relationships": () => full('<Relationship Type="a/b" Target="c"/>'),
  "attributes of one tag": () => full('a="b" ', "<a "),
};

describe("the check of a Word file takes no long time over any part of 20 MB", () => {
  it.each(Object.entries(PARTS))("made of %s", (_name, make) => {
    const text = make();
    expect(text.length).toBeGreaterThan(DOCX_LIMITS.xmlPartBytes - 100);
    const part = bytes(text);
    finishes(() => decodeXmlPart(part));
    finishes(() => holdsEmbeddedPage("word/document.xml", part));
    finishes(() => holdsEmbeddedPage("word/_rels/document.xml.rels", part));
    finishes(() => readRelationships(text));
    finishes(() => checkXmlDepth(text));
  }, 120_000);

  it("nor over one address or text that long", () => {
    for (const text of [full("a"), full("&"), full("&#1"), full("&#1", "", ";"), full("&#x"), full("<"), full(".xml"), full(".xml", "", "?"), full("a+", "", ":"), full(" "), full("/")]) {
      finishes(() => decodeXmlText(text));
      finishes(() => escapeXmlText(text));
      for (const type of ["header", "image"]) finishes(() => isSafeRelationship({ id: "a", type, fullType: type, target: text, external: false }));
      finishes(() => readRelationships('<Relationship Type="' + text.replace(/["<]/g, "") + '" Target="' + text.replace(/["<]/g, "") + '"/>'));
    }
  }, 120_000);
});
