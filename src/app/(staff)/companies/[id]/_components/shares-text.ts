// Share counts arrive as BigInt strings. Shown with thousands separators.
export function sharesText(value: string | number): string {
  return Number(value).toLocaleString("en-SG");
}
