import { AGREEMENT_PROTOTYPE_TAGS as TAGS } from "@/lib/templates/oak-doc/agreement-prototype-tags";
import type { AgreementToken } from "@/lib/templates/agreement/agreement-tokens";
import type { Converter } from "./convert-types";

// The place in an Oakportal layout each Word layout field becomes.
const PLACES: ReadonlyMap<string, AgreementToken> = new Map([
  [TAGS.feeCompanyName, "fee.companyName"],
  [TAGS.feeSowName, "fee.serviceName"],
  [TAGS.feeSowAmount, "fee.serviceAmount"],
  [TAGS.feeChargeDescription, "fee.chargeDescription"],
  [TAGS.feeChargeAmount, "fee.chargeAmount"],
  [TAGS.entityName, "agreementCompany.name"],
  [TAGS.entityUen, "agreementCompany.uen"],
]);

// The converter while it reads the layout inside an agreement slot: the layout's fields become its places and no questions, and what it notes
// is kept apart, because a layout that does not fit is given up as a whole.
export function agreementLayoutContext(cx: Converter): Converter {
  return { ...cx, notes: [], fields: new Map(), entered: [], layout: PLACES };
}
