import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { AGREEMENT_TOKENS } from "./agreement-tokens";

const named = (label: string) => "[" + label + "]";

// An agreement whose every value is its own name, so the template editor shows which words are filled in: one company, one service, one charge.
export const NAMED_AGREEMENT: OakDocAgreement = {
  entities: [{ id: "company", name: named(AGREEMENT_TOKENS["fee.companyName"]), uen: named(AGREEMENT_TOKENS["agreementCompany.uen"]) }],
  services: [
    {
      id: "service",
      name: named(AGREEMENT_TOKENS["fee.serviceName"]),
      html: "<p>[Scope of work of each service]</p>",
      fees: [{ entityId: "company", description: named(AGREEMENT_TOKENS["fee.chargeDescription"]), amountText: named(AGREEMENT_TOKENS["fee.chargeAmount"]), wholeAmountText: named(AGREEMENT_TOKENS["fee.chargeAmount"]) }],
    },
  ],
};
