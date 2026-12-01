// Characters XML forbids: most control characters and the two non-characters U+FFFE and U+FFFF.
const FORBIDDEN = new RegExp("[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f" + String.fromCharCode(0xfffe, 0xffff) + "]", "g");

// Text made safe to place inside an XML element: &, < and > escaped, and characters XML forbids dropped.
export function escapeXmlText(value: string): string {
  return value.replace(FORBIDDEN, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
