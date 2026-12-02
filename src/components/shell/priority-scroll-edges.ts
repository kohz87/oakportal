/** Which sides of a sideways-scrolling strip still have tabs out of sight (a few pixels of slack count as the edge). */
export function priorityScrollEdges(scrollLeft: number, clientWidth: number, scrollWidth: number): { left: boolean; right: boolean } {
  const slack = 8;
  if (scrollWidth <= clientWidth + 1) return { left: false, right: false };
  return { left: scrollLeft > slack, right: scrollLeft + clientWidth < scrollWidth - slack };
}
