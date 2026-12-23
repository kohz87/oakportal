import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";

// The rows of the standard fee table, as the Word letter has it (build-default-fee-table.ts): a Description and Fee header, then each company's
// name with its fees under it, a blank row between companies.
export function standardFeeRows(agreement: OakDocAgreement): TiptapNode[] {
  const cell = (text: string, options: { type?: string; mark?: string; span?: number } = {}): TiptapNode => {
    const marks: TiptapMark[] = options.mark ? [{ type: options.mark }] : [];
    const words = text === "" ? {} : { content: [{ type: "text", text, ...(marks.length > 0 ? { marks } : {}) }] };
    return { type: options.type ?? "tableCell", ...(options.span ? { attrs: { colspan: options.span } } : {}), content: [{ type: "paragraph", ...words }] };
  };
  const row = (...content: TiptapNode[]): TiptapNode => ({ type: "tableRow", content });
  const companies = agreement.entities
    .map((entity) => ({ entity, fees: agreement.services.flatMap((service) => service.fees.filter((fee) => fee.entityId === entity.id)) }))
    .filter(({ fees }) => fees.length > 0);
  return [
    row(cell("Description", { type: "tableHeader", mark: "bold" }), cell("Fee", { type: "tableHeader", mark: "bold" })),
    ...companies.flatMap(({ entity, fees }, index) => [
      ...(index > 0 ? [row(cell("", { span: 2 }))] : []),
      row(cell(entity.name, { mark: "underline", span: 2 })),
      ...fees.map((fee) => row(cell(fee.description), cell(fee.amountText))),
    ]),
  ];
}
