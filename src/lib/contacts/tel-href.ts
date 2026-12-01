// The tel: link for a phone number: digits with a leading + kept, so a phone dials it. A number with no digits has no link.
export function telHref(value: string): string | null {
  const text = value.trim();
  const digits = text.replace(/\D/g, "");
  if (digits.length < 6) return null;
  return "tel:" + (text.startsWith("+") ? "+" : "") + digits;
}
