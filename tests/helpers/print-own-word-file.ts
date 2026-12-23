import { buildDocx } from "@/lib/docx/build-docx";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import type { ConvertedOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { marginsInPage } from "@/lib/templates/margins/margins-in-page";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { readEditableHtml } from "@/server/generation/read-editable-html";

const WORKSPACE = { top: 25, right: 20, bottom: 25, left: 20 };

// The Word file Oakportal makes of the printable page of a converted template, printed by LibreOffice.
export async function printOwnWordFile(html: string, pageSize: ConvertedOakDoc["pageSize"]): Promise<Uint8Array> {
  const file = await buildDocx({ title: "ZZ", pageSize, margins: WORKSPACE, textMargins: marginsInPage(html), headerHtml: "", footerHtml: "", bodyHtml: readEditableHtml(html), pageFont: pageFontOf(html), follows: true });
  const pdf = await convertDocxToPdf(file);
  if (pdf.kind !== "pdf") throw new Error("LibreOffice is not on this computer.");
  return pdf.bytes;
}
