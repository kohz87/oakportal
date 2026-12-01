import { cloneNode } from "domhandler";
import type { Element } from "domhandler";
import { AGREEMENT_PROTOTYPE_TAGS as TAGS } from "./agreement-prototype-tags";
import { detachNode } from "./detach-node";
import { fillPrototypeField } from "./fill-prototype-field";
import { findControlsTagged } from "./find-controls-tagged";
import { insertBeforeNode } from "./insert-before-node";
import { normaliseLabel } from "./normalise-label";
import type { OakDocAgreementFee, OakDocAgreementService } from "./oak-doc-agreement-types";
import { paragraphHolding } from "./paragraph-holding";
import { unwrapSdt } from "./unwrap-sdt";

// Fills one service's row of a fee layout. A service with a single charge named like the service shows its amount on the service line;
// otherwise each charge is a labelled line under the service name with its amount beside it (or, when the layout has a charge row, a row of
// its own, even for a single charge). Amounts are never added up.
export function fillSowRow(row: Element, service: OakDocAgreementService, fees: readonly OakDocAgreementFee[]): void {
  const chargeRow = findControlsTagged(row, TAGS.feeChargeRow)[0];
  if (chargeRow) {
    for (const fee of fees) {
      const copy = cloneNode(chargeRow, true);
      fillPrototypeField(copy, TAGS.feeChargeDescription, fee.description);
      fillPrototypeField(copy, TAGS.feeChargeAmount, fee.wholeAmountText);
      insertBeforeNode(chargeRow, copy);
      unwrapSdt(copy);
    }
    detachNode(chargeRow);
    fillPrototypeField(row, TAGS.feeSowName, service.name);
    fillPrototypeField(row, TAGS.feeSowAmount, "");
    return;
  }
  const descriptionLine = paragraphHolding(row, TAGS.feeChargeDescription);
  const amountLine = paragraphHolding(row, TAGS.feeChargeAmount);
  const compact = fees.length === 1 && normaliseLabel(fees[0]?.description ?? "") === normaliseLabel(service.name);
  fillPrototypeField(row, TAGS.feeSowName, service.name);
  fillPrototypeField(row, TAGS.feeSowAmount, compact ? (fees[0]?.wholeAmountText ?? "") : "");
  if (!compact) {
    for (const fee of fees) {
      if (descriptionLine) {
        const line = cloneNode(descriptionLine, true);
        fillPrototypeField(line, TAGS.feeChargeDescription, fee.description);
        insertBeforeNode(descriptionLine, line);
      }
      if (amountLine) {
        const line = cloneNode(amountLine, true);
        fillPrototypeField(line, TAGS.feeChargeAmount, fee.wholeAmountText);
        insertBeforeNode(amountLine, line);
      }
    }
  }
  if (descriptionLine) detachNode(descriptionLine);
  if (amountLine) detachNode(amountLine);
}
