import { convertDocxToPdf } from "../../../src/lib/pdf/convert-docx-to-pdf";
import { htmlToPdf } from "../../../src/lib/pdf/html-to-pdf";
import { fillOakDoc } from "../../../src/lib/templates/oak-doc/fill-oak-doc";
import type { ConvertedOakDoc } from "../../../src/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { UndecidedConditionError } from "../../../src/lib/templates/oak-doc/undecided-condition-error";
import { printCases } from "./print-cases";
import type { PrintCase } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import type { PageMargins } from "../../../src/lib/templates/template-page-css";
import { sampleHtml } from "./sample-html";

export type PrintedSample = { answers: PrintCase["answers"]; word: Uint8Array | null; made: Uint8Array; html: string; sections: string[] };

// The Word template and the converted one as PDFs, both filled with the same made-up answers, once for each case (print-cases.ts). The Word file prints without its header and footer, which do not carry over.
// Both print what a finished document has. A gap that is marked on Oakportal's page and not in the Word file therefore counts as a difference.
// sections: those of the converted template that printed.
// oneRefused: whether only one of the two refuses a set of answers in which something is not known, or each for another reason. A refused set prints nothing.
// word is null when this computer has no LibreOffice.
export async function printSamples(bytes: Uint8Array, converted: ConvertedOakDoc, only?: PrintCase["answers"]): Promise<{ printed: PrintedSample[]; oneRefused: boolean }> {
  const { source, cases } = await printCases(bytes, converted);
  const printed: PrintedSample[] = [];
  let oneRefused = false;
  // What a condition asks for that is not known, where that refuses the document.
  const refusal = (err: unknown) => {
    if (err instanceof UndecidedConditionError) return err;
    throw err;
  };
  for (const { answers, fill, data, tested } of cases.filter((one) => only === undefined || one.answers === only)) {
    const filled = await fillOakDoc(source, fill).catch(refusal);
    const page = await Promise.resolve().then(() => sampleHtml(converted, fill, data, tested)).catch(refusal);
    if (filled instanceof UndecidedConditionError || page instanceof UndecidedConditionError) {
      const [there, here] = [filled, page].map((one) => (one instanceof UndecidedConditionError ? one.fields.join() : null));
      oneRefused ||= there !== here;
      continue;
    }
    const { html, sections } = page;
    const [word, made] = await Promise.all([convertDocxToPdf(filled.bytes), htmlToPdf({ html, pageSize: converted.pageSize, margins: converted.doc.attrs!.margins as PageMargins })]);
    printed.push({ answers, word: word.kind === "pdf" ? word.bytes : null, made, html, sections });
    if (word.kind !== "pdf") break;
  }
  return { printed, oneRefused };
}
