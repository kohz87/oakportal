// How many letters of a box, spaces not counted, stand before this place in it.
export function lettersBefore(box: Element, text: Text, offset: number): number {
  const before = document.createRange();
  before.setStart(box, 0);
  before.setEnd(text, offset);
  return before.toString().replace(/\s/g, "").length;
}
