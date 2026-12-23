import { buildDocx } from "@/lib/docx/build-docx";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import type { ConvertedOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { prepareWordCopy } from "@/lib/templates/oak-doc/to-tiptap/prepare-word-copy";
import { sampleFill } from "@/lib/templates/oak-doc/to-tiptap/sample-fill";
import { pageFontOf } from "@/lib/templates/page-font-of";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { sampleHtml } from "../../scripts/migration/convert-word/sample-html";

// The Word file Oakportal makes of a converted template, with the answers print-samples.ts gives, printed by LibreOffice.
export async function printOwnWordFile(bytes: Uint8Array, converted: ConvertedOakDoc, margins: PageMargins): Promise<Uint8Array> {
  const { fill, data } = sampleFill(await prepareWordCopy(bytes), converted.fields, { when: "", values: {}, officers: 2 });
  const html = sampleHtml(converted, fill, data);
  const pdf = await convertDocxToPdf(await buildDocx({ title: "ZZ", pageSize: "A4", margins, headerHtml: "", footerHtml: "", bodyHtml: readEditableHtml(html), pageFont: pageFontOf(html), follows: true }));
  if (pdf.kind !== "pdf") throw new Error("LibreOffice is not on this computer.");
  return pdf.bytes;
}
