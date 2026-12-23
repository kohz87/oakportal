import { normaliseLabel } from "@/lib/templates/oak-doc/normalise-label";
import type { OakDocAgreement, OakDocAgreementFee, OakDocAgreementService } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import type { TableLook } from "@/lib/templates/block-look/block-look-types";
import type { FeeRow } from "@/lib/templates/sections/agreement-attrs-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { chargeLines } from "./charge-lines";
import { fillLayout } from "./fill-layout";
import { standardFeeRows } from "./standard-fee-rows";

// The fee table of an agreement as an ordinary table, by the template's own layout or the standard one: each company with fees, with its
// services in the order drafted. A service whose single charge is named like it shows the amount on its own line; otherwise each charge has
// its line. look: the place and width of a layout of its own. The words and amounts are those the Word letter prints (render-fee-prototype.ts, fill-sow-row.ts), and amounts are never added up.
export function expandFeeTable(rows: readonly FeeRow[] | null, agreement: OakDocAgreement, look?: TableLook): TiptapNode[] {
  if (!rows) return [{ type: "table", content: standardFeeRows(agreement) }];
  const inside = rows.filter(({ part }) => part === "service" || part === "charge");
  const at = rows.findIndex(({ part }) => part !== "once");
  const lines = chargeLines(inside.filter(({ part }) => part === "service").map(({ row }) => row));
  const hasChargeRows = inside.some(({ part }) => part === "charge");

  const serviceRows = (service: OakDocAgreementService, fees: readonly OakDocAgreementFee[], company: string): TiptapNode[] => {
    const compact = !hasChargeRows && fees.length === 1 && normaliseLabel(fees[0]!.description) === normaliseLabel(service.name);
    const known = { "fee.companyName": company, "fee.serviceName": service.name, "fee.serviceAmount": compact ? fees[0]!.wholeAmountText : "" };
    const charge = (node: TiptapNode, fee: OakDocAgreementFee) => fillLayout(node, { ...known, "fee.chargeDescription": fee.description, "fee.chargeAmount": fee.wholeAmountText });
    const cell = (node: TiptapNode): TiptapNode => {
      const content = (node.content ?? []).flatMap((line) => (line !== lines.description && line !== lines.amount ? [fillLayout({ type: "x", content: [line] }, known).content![0]!] : compact ? [] : fees.map((fee) => charge(line, fee))));
      return { ...node, content: content.length > 0 ? content : [{ type: "paragraph" }] };
    };
    const first = inside.findIndex(({ part }) => part === "charge");
    return inside.flatMap(({ part, row }, index) => {
      if (part === "service") return [{ ...row, content: (row.content ?? []).map(cell) }];
      // All of a charge's rows, then all of the next one's.
      return index === first ? fees.flatMap((fee) => inside.filter((one) => one.part === "charge").map((one) => charge(one.row, fee))) : [];
    });
  };

  const companies = agreement.entities.flatMap((entity) => {
    const services = agreement.services.map((service) => ({ service, fees: service.fees.filter((fee) => fee.entityId === entity.id) })).filter(({ fees }) => fees.length > 0);
    if (services.length === 0) return [];
    const first = rows.findIndex(({ part }) => part === "service" || part === "charge");
    return rows.flatMap(({ part, row }, index) => {
      if (part === "company") return [fillLayout(row, { "fee.companyName": entity.name })];
      return index === first ? services.flatMap(({ service, fees }) => serviceRows(service, fees, entity.name)) : [];
    });
  });
  const content = rows.flatMap(({ part, row }, index) => [...(index === at ? companies : []), ...(part === "once" ? [row] : [])]);
  return content.length > 0 ? [{ type: "table", ...(look ? { attrs: { look } } : {}), content }] : [];
}
