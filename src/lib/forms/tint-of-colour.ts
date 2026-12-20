// Maps any stored colour (a #rgb or #rrggbb text) to the nearest of the app's soft tint tokens, so a stored colour is never
// printed into CSS: the caller shows var(--<tint>Bg). A colour with almost no colour in it is grey; otherwise the hue picks the tint. Anything
// that is not a hex colour reads as null.
import { readHexColour } from "@/lib/forms/read-json/read-hex-colour";

export type InfoTint = "red" | "amber" | "green" | "blue" | "violet" | "grey";

export function tintOfColour(raw: unknown): InfoTint | null {
  const hex = readHexColour(raw);
  if (hex === null) return null;
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  if (chroma < 0.07) return "grey";
  let hue = max === r ? ((g - b) / chroma) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  hue = (hue * 60 + 360) % 360;
  if (hue < 15 || hue >= 345) return "red";
  if (hue < 70) return "amber";
  if (hue < 170) return "green";
  if (hue < 240) return "blue";
  return "violet";
}
