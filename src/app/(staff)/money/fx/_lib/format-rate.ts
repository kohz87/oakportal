// A rate as the table shows it: six decimals (1.273100, 0.008410), and more for a very small rate so it keeps at least four
// significant figures (0.00007200 rather than 0.000072). The inverse has four decimals (0.7854, 11792.4817).
export function formatRate(text: string | null, decimals = 6): string {
  if (text === null) return "—";
  const value = Number(text);
  if (!Number.isFinite(value)) return text;
  const small = value > 0 && decimals === 6 ? 3 - Math.floor(Math.log10(value)) : 0;
  return value.toFixed(Math.min(8, Math.max(decimals, small)));
}
