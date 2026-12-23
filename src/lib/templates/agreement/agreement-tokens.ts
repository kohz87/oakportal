import type { FeeRowPart } from "@/lib/templates/sections/agreement-attrs-schema";

// The places in an agreement block's layout that are filled from the agreement, with what each is called on screen.
export const AGREEMENT_TOKENS = {
  "fee.companyName": "Company name",
  "fee.serviceName": "Service name",
  "fee.serviceAmount": "Service amount",
  "fee.chargeDescription": "Charge",
  "fee.chargeAmount": "Charge amount",
  "agreementCompany.name": "Company name",
  "agreementCompany.uen": "UEN",
} as const;

export type AgreementToken = keyof typeof AGREEMENT_TOKENS;

// Which of them each kind of fee row can hold. A charge row stands inside its service's, and that inside its company's.
export const FEE_ROW_TOKENS: Readonly<Record<FeeRowPart, readonly AgreementToken[]>> = {
  once: [],
  company: ["fee.companyName"],
  service: ["fee.companyName", "fee.serviceName", "fee.serviceAmount", "fee.chargeDescription", "fee.chargeAmount"],
  charge: ["fee.companyName", "fee.serviceName", "fee.serviceAmount", "fee.chargeDescription", "fee.chargeAmount"],
};

export const COMPANY_LINE_TOKENS: readonly AgreementToken[] = ["agreementCompany.name", "agreementCompany.uen"];
