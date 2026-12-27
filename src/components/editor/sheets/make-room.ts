// The attribute of what makes room before a page: the room itself, or the block that has it above it.
export const ROOM = "data-oak-room";

// The empty box that makes room before a page: a line of its own in a paragraph, or a row of a table. Its height is set by the sheets (run-sheets.ts).
export function makeRoom(name: string, tag: "span" | "tr"): HTMLElement {
  const room = document.createElement(tag);
  room.className = "oak-room";
  room.setAttribute(ROOM, name);
  room.contentEditable = "false";
  return room;
}
