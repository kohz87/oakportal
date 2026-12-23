import { convertDocxToPdf } from "../../../src/lib/pdf/convert-docx-to-pdf";
import { htmlToPdf } from "../../../src/lib/pdf/html-to-pdf";
import { fillOakDoc } from "../../../src/lib/templates/oak-doc/fill-oak-doc";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { printCases } from "./print-cases";
import type { PrintCase } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import type { PageMargins } from "../../../src/lib/templates/template-page-css";
import { sampleHtml } from "./sample-html";

export type PrintedSample = { answers: PrintCase["answers"]; word: Uint8Array | null; made: Uint8Array; html: string };

// The Word template and the converted one as PDFs, both filled with the same made-up answers, once for each case (print-cases.ts). The Word file prints without its header and footer, which do not carry over.
// A blank stands as {{key}} in both; Oakportal's yellow behind it, which no finished document has, is left out.
// word is null when this computer has no LibreOffice.
export async function printSamples(bytes: Uint8Array, converted: ConvertedOakDoc, only?: PrintCase["answers"]): Promise<PrintedSample[]> {
  const { source, cases } = await printCases(bytes, converted);
  const printed: PrintedSample[] = [];
  for (const { answers, fill, data } of cases.filter((one) => only === undefined || one.answers === only)) {
    const filled = await fillOakDoc(source, fill);
    const html = sampleHtml(converted, fill, data).replaceAll('<span class="tpl-missing">', "<span>");
    const [word, made] = await Promise.all([convertDocxToPdf(filled.bytes), htmlToPdf({ html, pageSize: converted.pageSize, margins: converted.doc.attrs!.margins as PageMargins })]);
    printed.push({ answers, word: word.kind === "pdf" ? word.bytes : null, made, html });
    if (word.kind !== "pdf") break;
  }
  return printed;
}
