import { useState } from "react";
import type { MilestoneDraft } from "./milestone-draft";
import { newMilestoneDraft } from "./new-milestone-draft";

// The milestone rows in the draft editor: add, change and remove, keeping the order.
export function useMilestoneDrafts(initial: MilestoneDraft[]) {
  const [items, setItems] = useState<MilestoneDraft[]>(initial);
  return {
    items,
    add: () => setItems((current) => [...current, newMilestoneDraft()]),
    update: (index: number, next: MilestoneDraft) =>
      setItems((current) => current.map((item, position) => (position === index ? next : item))),
    remove: (index: number) => setItems((current) => current.filter((_, position) => position !== index)),
  };
}
