// How far a page has to scroll so that a box can be read between what covers its top and its foot (band), with room left on both sides: 0 when it can be read already. One that is higher than the band shows from its start.
export function scrollToShow(box: { top: number; bottom: number }, band: { top: number; bottom: number }, room = 24): number {
  // On a very low screen there is no room to leave.
  const edge = Math.min(room, Math.max(0, (band.bottom - band.top) / 4));
  const [top, bottom] = [band.top + edge, band.bottom - edge];
  if (box.bottom - box.top <= bottom - top) return box.top < top ? box.top - top : box.bottom > bottom ? box.bottom - bottom : 0;
  return box.top >= top && box.top <= top + (bottom - top) / 3 ? 0 : box.top - top;
}
