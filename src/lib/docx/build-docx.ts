import { Document, Footer, Header, Packer, Paragraph } from "docx";
import { parseDocument } from "htmlparser2";
import { bandBlocks } from "./band-blocks";
import { blockNodes } from "./block-nodes";
import { DOCUMENT_FONTS, type FontKey } from "@/lib/templates/letter/document-fonts";
import type { PageFont } from "@/lib/templates/template-page-css";
import { docxStyles } from "./docx-styles";
import { newBlockContext } from "./new-block-context";
import { numberingConfig } from "./numbering-config";
import { pageSetup, type MarginsMm } from "./page-setup";
import type { ListRegistry } from "./types";

export interface BuildDocxInput {
  title: string;
  bodyHtml: string;
  /** The font and spacing the document was made with; without it, those of every template. */
  pageFont?: PageFont;
  /** Whether its paragraphs follow the font and size of their words (letter-rule.ts); without it they do not. */
  follows?: boolean;
  pageSize: "A4" | "LETTER";
  /** The workspace's margins, where the letterhead stands. The text has them too, unless textMargins gives it others. */
  margins: MarginsMm;
  textMargins?: MarginsMm | null;
  /** The letterhead bands as HTML (their images as data URIs); empty for none. */
  headerHtml: string;
  footerHtml: string;
  /** The font of those bands (band-font.ts); without it they have that of the text. */
  bandFont?: FontKey | null;
}

// Makes the Word file for a document body: the same headings, text styles, lists, tables, rules and page
// breaks as the PDF, on the same page size and margins, with the letterhead bands as the page header and footer.
export async function buildDocx(input: BuildDocxInput): Promise<Uint8Array> {
  const setup = pageSetup(input.pageSize, input.margins, input.textMargins ?? undefined);
  const registry: ListRegistry = { ordered: [] };
  // The default page counts its lines from the size of the text, in Word too (docx-styles.ts).
  const ownLine = typeof input.pageFont === "object" ? DOCUMENT_FONTS[input.pageFont.font].line : 1;
  const isFromWord = typeof input.pageFont === "object" && input.pageFont.justify !== undefined;
  const isOlder = typeof input.pageFont === "object" && input.pageFont.justify === "word";
  const body = blockNodes(parseDocument(input.bodyHtml).children, { ...newBlockContext(setup.widthTwips, registry, null, input.follows, ownLine, typeof input.pageFont === "object" && input.pageFont.spaces === "kept"), insideIndent: isOlder });
  const band = (html: string) => bandBlocks(html, pageSetup(input.pageSize, input.margins).widthTwips, registry, input.margins, input.textMargins ?? null, input.bandFont ? DOCUMENT_FONTS[input.bandFont].label : null);
  const header = band(input.headerHtml);
  const footer = band(input.footerHtml);
  const doc = new Document({
    title: input.title,
    creator: "Oakportal",
    // Word lays justified lines out as it did for the file the template was made from. Else a line that ends in a line break is not stretched to the margin, as in the PDF (lay-out-justified.ts).
    ...(isOlder ? { compatibility: { version: 14 } } : registry.breaksJustified && !isFromWord ? { compatibility: { doNotExpandShiftReturn: true } } : {}),
    styles: docxStyles(input.pageFont ?? "gelasio"),
    numbering: { config: numberingConfig(registry) },
    sections: [
      {
        properties: { page: setup.page },
        headers: header.length > 0 ? { default: new Header({ children: header }) } : undefined,
        footers: footer.length > 0 ? { default: new Footer({ children: footer }) } : undefined,
        children: body.length > 0 ? body : [new Paragraph({})],
      },
    ],
  });
  return new Uint8Array(await Packer.toBuffer(doc));
}
