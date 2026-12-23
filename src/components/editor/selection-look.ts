import type { EditorState } from "@tiptap/pm/state";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { selectedParagraphs } from "./selected-paragraphs";

type Shown<T> = T | "default" | null;
export type SelectionLook = { [K in "before" | "after" | "line" | "over" | "under" | "tabs"]: Shown<NonNullable<ParagraphLook[K]>> };

// What the spacing menu shows for the selected paragraphs. "default": as the template has it; null: they differ.
export function selectionLook(state: Pick<EditorState, "doc" | "selection">): SelectionLook {
  const looks = selectedParagraphs(state).map(({ node }) => (node.attrs.look ?? {}) as ParagraphLook);
  const shown = <K extends keyof SelectionLook>(name: K) => {
    const values = new Set(looks.map((look) => JSON.stringify(look[name] ?? "default")));
    return (values.size > 1 ? null : JSON.parse([...values][0] ?? '"default"')) as SelectionLook[K];
  };
  return { before: shown("before"), after: shown("after"), line: shown("line"), over: shown("over"), under: shown("under"), tabs: shown("tabs") };
}
