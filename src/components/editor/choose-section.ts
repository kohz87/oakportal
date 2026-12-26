import type { EditorState, Transaction } from "@tiptap/pm/state";
import { sectionStep } from "./section-step";

// Chooses a section, or none: the list and the paper mark it, and one that is off shows on the paper for as long.
export function chooseSection(state: EditorState, id: string | null): Transaction {
  return sectionStep(state.tr, id).setMeta("addToHistory", false);
}
