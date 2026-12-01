// The contact type filter in plain words for the empty list to name; nothing for "All".
export function contactFilterLabels(contactType: string | undefined): string[] {
  if (contactType === "INDIVIDUAL") return ["Type: Individual"];
  if (contactType === "CORPORATE") return ["Type: Corporate"];
  return [];
}
