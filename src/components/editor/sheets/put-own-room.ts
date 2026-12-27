import { findLetter } from "./find-letter";
import { makeRoom, ROOM } from "./make-room";

const BLOCK = "p,h1,h2,h3,h4,pre,hr,li,div";

export type OwnRoom = { name: string; box: () => Element | null; letters: number; before: boolean; row: boolean };

// Makes the room before a page inside a block the editor draws by itself, as one piece: a long value, the services of an agreement, wording of the library. The editor doesn't look into those.
export function putOwnRoom({ name, box: find, letters, before, row }: OwnRoom): void {
  const box = find();
  if (!box) return;
  if (before && letters === 0 && !row) return box.setAttribute(ROOM, name);
  const found = findLetter(box, letters);
  if (!found) return;
  const inside = "text" in found ? found.text.parentElement! : found.element;
  const line = row ? inside.closest("tr") : null;
  if (line && box.contains(line)) {
    if (line.previousElementSibling) line.before(makeRoom(name, "tr"));
    else line.closest("table")!.setAttribute(ROOM, name);
  } else if (before) {
    const block = inside.closest(BLOCK);
    (block && box.contains(block) ? block : box).setAttribute(ROOM, name);
  } else if ("element" in found) found.element.before(makeRoom(name, "span"));
  else (found.offset > 0 ? found.text.splitText(found.offset) : found.text).before(makeRoom(name, "span"));
}
