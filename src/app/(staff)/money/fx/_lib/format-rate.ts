// A rate as the table shows it: four decimals (1.2731), a little more for small rates (0.00841).
export function formatRate(text: string | null): string {
  if (text === null) return "—";
  const value = Number(text);
  if (!Number.isFinite(value) || value === 0) return text;
  const decimals = value >= 0.1 ? 4 : value >= 0.01 ? 5 : 6;
  return value.toFixed(decimals);
}
