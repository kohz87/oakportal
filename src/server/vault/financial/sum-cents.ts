// Sum of integer cents.
export function sumCents(values: bigint[]): bigint {
  return values.reduce((total, value) => total + value, BigInt(0));
}
