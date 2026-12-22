import { escapeHtml } from "./escape-html";
import type { TiptapNode } from "./tiptap-types";

const EMBEDDED = /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/]+=*$/;

// A picture in a made document. Only one that is embedded prints: the PDF printer fetches nothing from the web.
export function renderImage({ attrs = {} }: TiptapNode): string {
  if (typeof attrs.src !== "string" || !EMBEDDED.test(attrs.src)) return "";
  const size = (["width", "height"] as const).map((name) => {
    const value = Number(attrs[name]);
    return Number.isInteger(value) && value > 0 && value < 10_000 ? " " + name + '="' + value + '"' : "";
  });
  return '<img src="' + attrs.src + '" alt="' + escapeHtml(typeof attrs.alt === "string" ? attrs.alt : "") + '"' + size.join("") + ">";
}
