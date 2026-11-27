import { ImageRun } from "docx";
import type { Element } from "domhandler";
import { imageSize } from "./image-size";

// An embedded picture for an img element with a data URI. Pictures that are not embedded (web links) or not
// PNG, JPEG or GIF are left out, the same as nothing being fetched from outside while printing.
export function imageRun(el: Element, maxWidthPx: number, maxHeightPx: number | null): ImageRun | null {
  const match = /^data:image\/[a-z+.-]+;base64,([A-Za-z0-9+/=\s]+)$/i.exec(el.attribs.src ?? "");
  if (!match) return null;
  const data = new Uint8Array(Buffer.from(match[1], "base64"));
  const size = imageSize(data);
  if (!size || size.width < 1 || size.height < 1) return null;
  const asked = Number(el.attribs.width);
  let width = Number.isFinite(asked) && asked > 0 ? asked : size.width;
  let height = width * (size.height / size.width);
  const scale = Math.min(1, maxWidthPx / width, maxHeightPx ? maxHeightPx / height : 1);
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));
  return new ImageRun({ type: size.type, data, transformation: { width, height }, altText: { name: "image", description: el.attribs.alt ?? "", title: "" } });
}
