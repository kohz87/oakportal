"use client";

import { useRef, useState, type PointerEvent, type RefObject } from "react";
import { dropPlace } from "./drop-place";

export type SectionDrag = { from: number; row: number; edge: "above" | "below"; index: number };

const EDGE = 90;

// Dragging a row of the list by its handle: where it would go is shown while it moves, and it goes there when it is let go. Escape leaves it where it was. Near the top or foot of the screen the page
// moves along.
export function useSectionDrag(list: RefObject<HTMLOListElement | null>, onMove: (from: number, index: number) => void) {
  const [drag, setDrag] = useState<SectionDrag | null>(null);
  const now = useRef<SectionDrag | null>(null);
  const set = (next: SectionDrag | null) => {
    now.current = next;
    setDrag(next);
  };
  const handle = (from: number) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return;
      const button = event.currentTarget;
      button.setPointerCapture(event.pointerId);
      const stop = (key: KeyboardEvent) => key.key === "Escape" && end(false);
      const move = (at: globalThis.PointerEvent) => {
        if (at.clientY < EDGE) window.scrollBy(0, -12);
        if (at.clientY > window.innerHeight - EDGE) window.scrollBy(0, 12);
        const rows = [...(list.current?.children ?? [])].map((one) => one.firstElementChild!.getBoundingClientRect());
        set({ from, ...dropPlace(rows, from, at.clientY) });
      };
      const up = () => end(true);
      const cancel = () => end(false);
      const end = (isDropped: boolean) => {
        button.removeEventListener("pointermove", move);
        button.removeEventListener("pointerup", up);
        button.removeEventListener("pointercancel", cancel);
        window.removeEventListener("keydown", stop, true);
        const last = now.current;
        set(null);
        if (isDropped && last && last.index !== from) onMove(from, last.index);
      };
      button.addEventListener("pointermove", move);
      button.addEventListener("pointerup", up);
      button.addEventListener("pointercancel", cancel);
      window.addEventListener("keydown", stop, true);
    },
  });
  return { drag, handle };
}
