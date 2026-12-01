import { escapeHtml } from "./escape-html";

// One band of the letterhead: the image, then the sanitized text. Images must already be data URIs.
export function letterheadBand(html: string | null, imageUri: string | null): string {
  const image = imageUri && imageUri !== "null" ? '<img src="' + escapeHtml(imageUri) + '" style="max-height:60px;max-width:100%"><br>' : "";
  return image + (html ?? "");
}
