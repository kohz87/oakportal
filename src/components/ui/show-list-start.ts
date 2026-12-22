// After a jump to another page of a list, brings the list's start into view: the box that holds the pager also holds the list.
// Nothing moves when the start is already on screen.
export function showListStart(pager: HTMLElement | null): void {
  const list = pager?.closest("nav")?.parentElement;
  if (!list) return;
  const top = list.getBoundingClientRect().top;
  // The pinned top bar covers this much of the screen (html's scroll padding, which scrollIntoView also keeps clear).
  const covered = parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (top < covered || top >= window.innerHeight) list.scrollIntoView({ block: "start" });
}
