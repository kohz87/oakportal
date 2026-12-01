import type { Element } from "domhandler";
import type { OakDocAgreement, OakDocAgreementFee } from "./oak-doc-agreement-types";
import { wordElement } from "./word-element";
import { wordTableRow } from "./word-table-row";
import { wordTableCell } from "./word-table-cell";

const WIDTH = 9000;
const DESCRIPTION = 6300;
const FEE = 2700;

// The standard fee table, for a letter whose fee slot holds no layout of its own: a Description and Fee header, then each company's name
// (underlined) with its fees under it, a blank row between companies.
export function buildDefaultFeeTable(agreement: OakDocAgreement): Element {
  const border = (name: string) => wordElement(name, { "w:val": "single", "w:sz": "4", "w:space": "0", "w:color": "000000" });
  const rows: Element[] = [wordTableRow([wordTableCell({ width: DESCRIPTION, text: "Description", bold: true }), wordTableCell({ width: FEE, text: "Fee", bold: true })], true)];
  const feeRow = (fee: OakDocAgreementFee) => wordTableRow([wordTableCell({ width: DESCRIPTION, text: fee.description }), wordTableCell({ width: FEE, text: fee.amountText })]);
  let groups = 0;
  for (const entity of agreement.entities) {
    const fees = agreement.services.flatMap((service) => service.fees.filter((fee) => fee.entityId === entity.id));
    if (fees.length === 0) continue;
    if (groups > 0) rows.push(wordTableRow([wordTableCell({ width: WIDTH, text: "", span: 2 })]));
    groups += 1;
    rows.push(wordTableRow([wordTableCell({ width: WIDTH, text: entity.name, underline: true, span: 2 })]));
    rows.push(...fees.map(feeRow));
  }
  return wordElement("w:tbl", {}, [
    wordElement("w:tblPr", {}, [
      wordElement("w:tblW", { "w:w": String(WIDTH), "w:type": "dxa" }),
      wordElement("w:tblBorders", {}, ["w:top", "w:left", "w:bottom", "w:right", "w:insideH", "w:insideV"].map(border)),
      wordElement("w:tblLayout", { "w:type": "fixed" }),
    ]),
    wordElement("w:tblGrid", {}, [wordElement("w:gridCol", { "w:w": String(DESCRIPTION) }), wordElement("w:gridCol", { "w:w": String(FEE) })]),
    ...rows,
  ]);
}
