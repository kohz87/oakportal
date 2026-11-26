// Display order from a form field. Blank is 0. A number is passed on as a number; anything else is passed on as text, so the service rejects it with its own message.
export function readDisplayOrder(raw: string): number | string {
  if (raw === "") return 0;
  const value = Number(raw);
  return Number.isFinite(value) ? value : raw;
}
