// An SSIC activity code as stored: exactly five digits. Anything else (blank, letters, a wrong length) gives null, so imported
// data never carries a code the company form would refuse.
export function ssicOrNull(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  return /^\d{5}$/.test(text) ? text : null;
}
