import type { ChildNode, ParentNode } from "domhandler";
import { ValidationError } from "@/lib/errors";
import { AGREEMENT_SLOT_TAGS } from "./agreement-prototype-tags";
import { buildDefaultFeeTable } from "./build-default-fee-table";
import { findControlsTagged } from "./find-controls-tagged";
import type { OakDocAgreement } from "./oak-doc-agreement-types";
import { paragraphIdSource } from "./paragraph-id-source";
import { renderEntityAppendix } from "./render-entity-appendix";
import { renderFeePrototype } from "./render-fee-prototype";
import { renderServiceSections } from "./render-service-sections";
import { replaceSlotControl } from "./replace-slot-control";
import { reseedCopy } from "./reseed-copy";

// Fills the three slots of an engagement letter in one part: the services (each scope of work in the slot's formatting), the fee table
// (the template's own layout, or the standard table) and the list of companies. Their copied content gets fresh ids. Throws a plain-English
// error when the letter is not made for an agreement, or a slot shares its line with other text. Returns how many slots were filled.
export function fillAgreementSlots(root: ParentNode, agreement: OakDocAgreement | undefined): number {
  const slots = [
    ...findControlsTagged(root, ...AGREEMENT_SLOT_TAGS.serviceSections).map((control) => ({ control, kind: "services" as const })),
    ...findControlsTagged(root, ...AGREEMENT_SLOT_TAGS.feeTable).map((control) => ({ control, kind: "fees" as const })),
    ...findControlsTagged(root, ...AGREEMENT_SLOT_TAGS.entityAppendix).map((control) => ({ control, kind: "companies" as const })),
  ];
  if (slots.length === 0) return 0;
  if (!agreement) {
    throw new ValidationError("This Word template lists an agreement's services, fees or companies, so it can only be made for an agreement. Start it from Money › Agreements.");
  }
  const ids = paragraphIdSource(root);
  let filled = 0;
  for (const { control, kind } of slots) {
    const nodes: ChildNode[] =
      kind === "services"
        ? renderServiceSections(control, agreement.services)
        : kind === "companies"
          ? renderEntityAppendix(control, agreement.entities)
          : (renderFeePrototype(control, agreement) ?? [buildDefaultFeeTable(agreement)]);
    if (!replaceSlotControl(control, nodes)) {
      throw new ValidationError("A services, fees or companies placeholder in this Word template shares its line with other text. Give it a line of its own.");
    }
    for (const node of nodes) reseedCopy(node, ids.nextId, ids.nextHex);
    filled += 1;
  }
  return filled;
}
