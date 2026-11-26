// Labels and select options for template and partial forms and lists.
export const TEMPLATE_CATEGORY_LABELS: Record<string, string> = {
  RESOLUTION: "Resolution",
  CONTRACT: "Contract",
  LETTER: "Letter",
  MINUTES: "Minutes",
  NOTICE: "Notice",
  CERTIFICATE: "Certificate",
  OTHER: "Other",
};

export const PARTIAL_CATEGORY_LABELS: Record<string, string> = {
  AGREEMENT: "Agreement",
  RESOLUTION: "Resolution",
  OTHER: "Other",
};

export const TEMPLATE_CATEGORY_OPTIONS = [
  { value: "RESOLUTION", label: "Resolution" },
  { value: "CONTRACT", label: "Contract" },
  { value: "LETTER", label: "Letter" },
  { value: "MINUTES", label: "Minutes" },
  { value: "NOTICE", label: "Notice" },
  { value: "CERTIFICATE", label: "Certificate" },
  { value: "OTHER", label: "Other" },
];

export const PARTIAL_CATEGORY_OPTIONS = [
  { value: "AGREEMENT", label: "Agreement" },
  { value: "RESOLUTION", label: "Resolution" },
  { value: "OTHER", label: "Other" },
];

export const PAGE_SIZE_OPTIONS = [
  { value: "A4", label: "A4" },
  { value: "LETTER", label: "Letter" },
];
