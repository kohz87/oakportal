import { htmlToPdf, type HtmlToPdfInput } from "./html-to-pdf";
import { linkSignMarks } from "./link-sign-marks";
import { readSignAnchors } from "./read-sign-anchors";
import type { SignAnchor } from "./sign-anchor-schema";

// Prints a document to PDF and says where each line of its signature blocks stands in it. The PDF holds none of the made-up addresses used to
// find that out; if one is left, printing fails rather than hand out a file with it.
export async function htmlToSignablePdf(input: HtmlToPdfInput): Promise<{ bytes: Uint8Array; anchors: SignAnchor[] }> {
  const { html, marks } = linkSignMarks(input.html);
  const result = await readSignAnchors(await htmlToPdf({ ...input, html }), marks);
  if (marks[0] && Buffer.from(result.bytes).includes(new URL(marks[0].url).host)) throw new Error("A made-up signature address is left in the PDF.");
  return result;
}
