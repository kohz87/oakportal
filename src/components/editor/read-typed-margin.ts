import { MOST_MARGIN_MM } from "@/lib/templates/margins/page-margins-schema";

// A typed page margin in millimetres to a hundredth ("25.4", "25,4 mm"), or null for anything that is none.
export function readTypedMargin(text: string): number | null {
  const plain = text.trim().replace(",", ".").replace(/\s*mm$/i, "");
  const mm = Math.round(Number(plain) * 100) / 100;
  return /^\d+(\.\d+)?$/.test(plain) && mm <= MOST_MARGIN_MM ? mm : null;
}
