
// A quantity for a tier line: thousands separated, trailing zeros in the fraction dropped ("1,000" or "12.5").
export function quantityText(value: string): string {
  const [whole = "0", fraction = ""] = value.split(".");
  const trimmed = fraction.replace(/0+$/, "");
  return Number(whole).toLocaleString("en-SG") + (trimmed ? "." + trimmed : "");
}
