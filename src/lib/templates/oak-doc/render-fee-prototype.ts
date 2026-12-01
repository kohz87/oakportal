import { cloneNode, isTag, type ChildNode, type Element } from "domhandler";
import { ValidationError } from "@/lib/errors";
import { AGREEMENT_PROTOTYPE_TAGS as TAGS } from "./agreement-prototype-tags";
import { childNamed } from "./child-named";
import { detachNode } from "./detach-node";
import { fillPrototypeField } from "./fill-prototype-field";
import { fillSowRow } from "./fill-sow-row";
import { findControlsTagged } from "./find-controls-tagged";
import { insertBeforeNode } from "./insert-before-node";
import type { OakDocAgreement } from "./oak-doc-agreement-types";
import { unwrapSdt } from "./unwrap-sdt";

// A fee layout the template owns: the fee slot holds one company group with one service row inside (and optionally a charge row inside
// that). Each company with fees gets its own copy of the group, with one row per service in the order drafted. Returns the slot's new
// content, or null when the slot has no group (the standard table is used instead).
export function renderFeePrototype(slot: Element, agreement: OakDocAgreement): ChildNode[] | null {
  const group = findControlsTagged(slot, TAGS.feeCompany)[0];
  if (!group) return null;
  if (findControlsTagged(group, TAGS.feeSowRow).length !== 1) {
    throw new ValidationError("This Word template's fee layout is not set up right: the company fee group must hold exactly one service row.");
  }
  for (const entity of agreement.entities) {
    const services = agreement.services
      .map((service) => ({ service, fees: service.fees.filter((fee) => fee.entityId === entity.id) }))
      .filter((entry) => entry.fees.length > 0);
    if (services.length === 0) continue;
    const copy = cloneNode(group, true);
    const rowPrototype = findControlsTagged(copy, TAGS.feeSowRow)[0];
    if (!rowPrototype) continue;
    for (const entry of services) {
      const row = cloneNode(rowPrototype, true);
      fillSowRow(row, entry.service, entry.fees);
      insertBeforeNode(rowPrototype, row);
      unwrapSdt(row);
    }
    detachNode(rowPrototype);
    fillPrototypeField(copy, TAGS.feeCompanyName, entity.name);
    insertBeforeNode(group, copy);
    unwrapSdt(copy);
  }
  detachNode(group);
  return [...(childNamed(slot, "w:sdtContent")?.children ?? [])].filter((node) => !isTag(node) || node.name !== "w:sdtPr");
}
