import type { SelectOption } from "@/components/ui";

export const ENTITY_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: "PRIVATE_LIMITED", label: "Private company limited by shares" },
  { value: "EXEMPTED_PRIVATE_LIMITED", label: "Exempt private company" },
  { value: "PUBLIC_LIMITED", label: "Public company" },
  { value: "PUBLIC_COMPANY_LIMITED_BY_GUARANTEE", label: "Public company limited by guarantee" },
  { value: "SOLE_PROPRIETORSHIP", label: "Sole proprietorship" },
  { value: "PARTNERSHIP", label: "Partnership" },
  { value: "LIMITED_PARTNERSHIP", label: "Limited partnership" },
  { value: "LIMITED_LIABILITY_PARTNERSHIP", label: "Limited liability partnership" },
  { value: "FOREIGN_COMPANY", label: "Foreign company" },
  { value: "VARIABLE_CAPITAL_COMPANY", label: "Variable capital company" },
  { value: "OTHER", label: "Other" },
];

export const COMPANY_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: "LIVE", label: "Live" },
  { value: "STRUCK_OFF", label: "Struck off" },
  { value: "WINDING_UP", label: "Winding up" },
  { value: "DISSOLVED", label: "Dissolved" },
  { value: "IN_LIQUIDATION", label: "In liquidation" },
  { value: "IN_RECEIVERSHIP", label: "In receivership" },
  { value: "AMALGAMATED", label: "Amalgamated" },
  { value: "CONVERTED", label: "Converted" },
  { value: "OTHER", label: "Other" },
];

// Value is "month-day", for example "12-31" for 31 Dec.
export const FYE_OPTIONS: readonly SelectOption[] = [
  { value: "1-31", label: "31 Jan" },
  { value: "2-28", label: "28 Feb" },
  { value: "3-31", label: "31 Mar" },
  { value: "4-30", label: "30 Apr" },
  { value: "5-31", label: "31 May" },
  { value: "6-30", label: "30 Jun" },
  { value: "7-31", label: "31 Jul" },
  { value: "8-31", label: "31 Aug" },
  { value: "9-30", label: "30 Sep" },
  { value: "10-31", label: "31 Oct" },
  { value: "11-30", label: "30 Nov" },
  { value: "12-31", label: "31 Dec" },
];
