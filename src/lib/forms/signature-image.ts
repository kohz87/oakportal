// A stored signature answer read as an image: a PNG or JPEG data URL, base64, up to 1,000,000 characters (what Oakcloud
// stored). Anything else (typed names, WebP, SVG, other text, oversized or broken data) is not an image and reads as null.
export const SIGNATURE_IMAGE_MAX_CHARACTERS = 1_000_000;

export interface SignatureImage {
  mimeType: "image/png" | "image/jpeg";
  /** The data URL as stored, with the type in lower case. */
  dataUrl: string;
}

const DATA_URL = /^data:image\/(png|jpe?g);base64,([A-Za-z0-9+/]+={0,2})$/i;

export function readSignatureImage(raw: unknown): SignatureImage | null {
  if (typeof raw !== "string" || raw.length > SIGNATURE_IMAGE_MAX_CHARACTERS) return null;
  const match = DATA_URL.exec(raw.trim());
  if (!match) return null;
  const png = match[1]!.toLowerCase() === "png";
  const mimeType = png ? "image/png" : "image/jpeg";
  return { mimeType, dataUrl: `data:${mimeType};base64,${match[2]}` };
}
