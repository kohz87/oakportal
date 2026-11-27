// The first family of a computed font-family list, without quotes.
export function primaryFamily(family: string): string {
  return (family.split(",")[0] ?? "").trim().replace(/["']/g, "");
}
