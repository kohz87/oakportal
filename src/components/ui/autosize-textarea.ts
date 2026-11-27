// Fallback for browsers without CSS field-sizing: set the height to the text height, so the page scrolls and the box
// never does. With field-sizing the browser already does this, so nothing is touched.
export function autosizeTextArea(node: HTMLTextAreaElement): void {
  if (typeof CSS !== "undefined" && CSS.supports("field-sizing", "content")) return;
  if (node.offsetParent === null && node.getClientRects().length === 0) return;
  const style = getComputedStyle(node);
  if (style.resize === "none") return;
  const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
  node.style.height = "auto";
  node.style.height = `${node.scrollHeight + border}px`;
}
