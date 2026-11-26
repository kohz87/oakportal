// How the signers take turns, as the page words it.
export function signingOrderLabel(order: string): string {
  if (order === "SEQUENTIAL") return "One by one";
  if (order === "MIXED") return "Groups";
  return "Parallel";
}
