export const RESPONSIBILITY_OPTIONS = [
  { value: "OAKCLOUD", label: "Our firm" },
  { value: "CLIENT", label: "Client" },
  { value: "EXTERNAL_PROVIDER", label: "External provider" },
  { value: "UNCONFIRMED", label: "To be confirmed" },
] as const;

const LABELS = new Map<string, string>(RESPONSIBILITY_OPTIONS.map((option) => [option.value, option.label]));

// The label for who files a deadline. A deadline with no filer set is filed by our firm.
export function responsibilityLabel(value: string | null | undefined): string {
  return LABELS.get(value || "OAKCLOUD") ?? "Our firm";
}
