// A menu that opens lower than the screen shows scrolls the page (not the menu) just far enough to bring its last line in view,
// keeping clear of the phone dock and the Ask Score button above it (about 150px) or a 16px margin on a desktop.
export function scrollPopIntoRoom(pop: HTMLElement): void {
  const reserve = window.matchMedia("(max-width:767.98px),(max-width:900px) and (max-height:560px)").matches ? 150 : 16;
  const box = pop.getBoundingClientRect();
  const overflow = box.bottom - (window.innerHeight - reserve);
  if (overflow > 0) window.scrollBy({ top: Math.min(overflow, Math.max(0, box.top - 60)) });
}
