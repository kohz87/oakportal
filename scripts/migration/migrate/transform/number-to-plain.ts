export function numberToPlain(value: number): string {
  if (!Number.isFinite(value)) throw new Error("Amount is not finite");
  return value.toFixed(10).replace(/0+$/, "").replace(/\.$/, "");
}
