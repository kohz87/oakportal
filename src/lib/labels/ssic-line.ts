// "Primary · 73100 Advertising activities": one labelled SSIC line. A code or a description alone shows that one; neither gives null.
export function ssicLine(label: string, code: string | null | undefined, description: string | null | undefined): string | null {
  const trimmedCode = (code ?? "").trim();
  const trimmedDescription = (description ?? "").trim();
  const text = trimmedCode && trimmedDescription ? trimmedCode + " " + trimmedDescription : trimmedCode || trimmedDescription;
  return text ? label + " · " + text : null;
}
