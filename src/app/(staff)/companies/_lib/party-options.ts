import type { SelectOption } from "@/components/ui";

export const OFFICER_ROLE_OPTIONS: readonly SelectOption[] = [
  { value: "DIRECTOR", label: "Director" },
  { value: "MANAGING_DIRECTOR", label: "Managing director" },
  { value: "ALTERNATE_DIRECTOR", label: "Alternate director" },
  { value: "NOMINEE_DIRECTOR", label: "Nominee director" },
  { value: "SECRETARY", label: "Secretary" },
  { value: "CEO", label: "CEO" },
  { value: "CFO", label: "CFO" },
  { value: "AUDITOR", label: "Auditor" },
  { value: "LIQUIDATOR", label: "Liquidator" },
  { value: "RECEIVER", label: "Receiver" },
  { value: "JUDICIAL_MANAGER", label: "Judicial manager" },
];

export const ID_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: "", label: "No ID type" },
  { value: "NRIC", label: "NRIC" },
  { value: "FIN", label: "FIN" },
  { value: "PASSPORT", label: "Passport" },
  { value: "UEN", label: "UEN" },
  { value: "OTHER", label: "Other" },
];

export const SHAREHOLDER_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "CORPORATE", label: "Corporate" },
];
