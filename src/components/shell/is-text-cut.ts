// True when an element's text does not fit its box (cut by an ellipsis or a line limit), so the full text is worth a hover title.
export function isTextCut(box: { scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number }): boolean {
  return box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1;
}
