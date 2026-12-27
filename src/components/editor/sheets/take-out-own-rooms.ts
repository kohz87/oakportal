import { ROOM } from "./make-room";
import type { OwnRoom } from "./put-own-room";

// Takes the rooms put-own-room.ts made out again, and joins the words they parted.
export function takeOutOwnRooms(paper: Element, own: readonly OwnRoom[]): void {
  for (const { name } of own) {
    for (const mark of paper.querySelectorAll("[" + ROOM + '="' + name + '"]')) {
      const { parentNode } = mark;
      if (mark.classList.contains("oak-room")) mark.remove();
      else mark.removeAttribute(ROOM);
      parentNode?.normalize();
    }
  }
}
