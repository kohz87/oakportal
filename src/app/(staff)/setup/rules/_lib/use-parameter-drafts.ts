import { useState } from "react";
import { newParameterDraft } from "./new-parameter-draft";
import type { ParameterDraft } from "./parameter-draft";

// The parameter rows in the draft editor: add, change and remove, keeping the order.
export function useParameterDrafts(initial: ParameterDraft[]) {
  const [items, setItems] = useState<ParameterDraft[]>(initial);
  return {
    items,
    add: () => setItems((current) => [...current, newParameterDraft()]),
    update: (index: number, next: ParameterDraft) =>
      setItems((current) => current.map((item, position) => (position === index ? next : item))),
    remove: (index: number) => setItems((current) => current.filter((_, position) => position !== index)),
  };
}
