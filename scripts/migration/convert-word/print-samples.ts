import { htmlToPdf } from "../../../src/lib/pdf/html-to-pdf";
import { convertDocxToPdf } from "../../../src/lib/pdf/convert-docx-to-pdf";
import { fillOakDoc } from "../../../src/lib/templates/oak-doc/fill-oak-doc";
import { openDocxZip } from "../../../src/lib/templates/oak-doc/open-docx-zip";
import { parseWordXml } from "../../../src/lib/templates/oak-doc/parse-word-xml";
import { readZipPart } from "../../../src/lib/templates/oak-doc/read-zip-part";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { prepareWordCopy } from "../../../src/lib/templates/oak-doc/to-tiptap/prepare-word-copy";
import { sampleFill } from "../../../src/lib/templates/oak-doc/to-tiptap/sample-fill";
import type { PageMargins } from "../../../src/lib/templates/template-page-css";
import { sampleHtml } from "./sample-html";
import { wordPageMargins } from "./word-page-margins";

export type PrintedSamples = { word: Uint8Array | null; made: Uint8Array; margins: PageMargins };

// The Word template and the converted one as PDFs, both filled with the same made-up answers: everything answered, two people in every list and post. The Word file prints
// without its header and footer, which do not carry over, and the converted template with the Word file's margins, so that what is compared is the text itself. word is null when this
// computer has no LibreOffice.
export async function printSamples(bytes: Uint8Array, converted: ConvertedOakDoc): Promise<PrintedSamples> {
  const copy = await prepareWordCopy(bytes);
  const { fill, data } = sampleFill(copy, converted.fields, { when: "", values: {}, officers: 2 });
  const filled = await fillOakDoc(copy.bytes, fill);
  const margins = wordPageMargins(parseWordXml((await readZipPart(await openDocxZip(bytes), "word/document.xml")) ?? "").doc);
  const html = sampleHtml(converted, fill, data);
  const [word, made] = await Promise.all([convertDocxToPdf(filled.bytes), htmlToPdf({ html, pageSize: "A4", margins })]);
  return { word: word.kind === "pdf" ? word.bytes : null, made, margins };
}
