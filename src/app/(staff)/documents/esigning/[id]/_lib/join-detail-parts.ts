// Joins the parts of a detail line with a middle dot, leaving out the empty ones: "3 pages · 1.2 MB".
export function joinDetailParts(parts: (string | null)[]): string {
  return parts.filter((part): part is string => part !== null).join(" · ");
}
