// Shows integer cents (a digit string or number) as dollars for a text input: "10000000" becomes "100000.00".
export function centsToDollarsInput(cents: string | number | bigint | null | undefined): string {
  if (cents === null || cents === undefined || cents === "") return "";
  const digits = String(cents).replace(/^0+(?=\d)/, "");
  if (!/^\d+$/.test(digits)) return "";
  const padded = digits.padStart(3, "0");
  return padded.slice(0, -2) + "." + padded.slice(-2);
}
