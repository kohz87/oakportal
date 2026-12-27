// Goes to the first box beside the document whose answer can't be used (aria-invalid): opens the group it is in, and on a phone the side that shows the boxes. False when every answer can be used.
export function focusWrongAnswer(): boolean {
  const box = document.querySelector<HTMLElement>(".live-side [data-live-key] [aria-invalid=true]");
  if (!box) return false;
  box.closest("details")?.setAttribute("open", "");
  if (box.offsetParent === null) document.querySelector<HTMLElement>(".live-view [role=tab][aria-selected=false]")?.click();
  // After the page has drawn the other side.
  requestAnimationFrame(() => {
    box.focus({ preventScroll: true });
    box.scrollIntoView({ block: "center" });
  });
  return true;
}
