import type { DraftLine } from "./financial-draft";

// A blank line with a key that stays the same while the person types in it.
export function newDraftLine(): DraftLine {
  return {
    key: "line-" + Math.random().toString(36).slice(2, 10),
    description: "",
    quantity: "1",
    unitPrice: "",
    amount: "",
  };
}
