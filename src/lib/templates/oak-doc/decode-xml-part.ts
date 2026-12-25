import { ValidationError } from "@/lib/errors";

// An XML declaration is far shorter than this.
const DECLARATION_LENGTH = 1000;

// The text of an XML part as LibreOffice will read it: UTF-16 by its first bytes, else in the encoding its declaration names, else UTF-8. A part in an
// encoding this server cannot read (UTF-7) is refused, because its tags could be hidden from the checks but not from LibreOffice.
export function decodeXmlPart(bytes: Uint8Array): string {
  const refused = () => new ValidationError("This Word file is written in a way that cannot be read safely. Open it in Word, save it there, and use the saved file.");
  const [a, b] = bytes;
  const wide = (a === 0xff && b === 0xfe) || (a === 0x3c && b === 0) ? "utf-16le" : (a === 0xfe && b === 0xff) || (a === 0 && b === 0x3c) ? "utf-16be" : null;
  let text = new TextDecoder(wide ?? "utf-8").decode(bytes);
  // Only the declaration itself is searched, never the whole part, so a long part costs no more than a short one.
  const head = text.slice(0, DECLARATION_LENGTH);
  if (/^<\?xml\s/.test(head)) {
    const end = head.indexOf("?>");
    const named = [...head.slice(0, Math.max(end, 0)).matchAll(/\bencoding\s*=\s*["']([^"']*)["']/g)].map((match) => match[1]!);
    if (end === -1 || named.length > 1) throw refused();
    if (named.length === 1) {
      try {
        const decoder = new TextDecoder(named[0]);
        if (!wide && !decoder.encoding.startsWith("utf-16")) text = decoder.decode(bytes);
      } catch {
        throw refused();
      }
    }
  }
  const start = text.search(/\S/);
  if ((start !== -1 && text[start] !== "<") || text.includes("\0")) throw refused();
  return text;
}
