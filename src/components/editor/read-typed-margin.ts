const MOST_MM = 80;

// A typed page margin in millimetres to a hundredth ("25.4", "25,4 mm"), or null for anything that is none.
export function readTypedMargin(text: string): number | null {
  const plain = text.trim().replace(",", ".").replace(/\s*mm$/i, "");
  const mm = Math.round(Number(plain) * 100) / 100;
  return /^\d+(\.\d+)?$/.test(plain) && mm <= MOST_MM ? mm : null;
}
