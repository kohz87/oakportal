import { PluginKey } from "@tiptap/pm/state";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What the template editor shows beside its text and never stores: the section that is chosen, the one the mouse is over in the list or on the paper, both by id, and the wording of the library's
// sections by their reference names.
export type SectionView = { chosen: string | null; hot: string | null; words: ReadonlyMap<string, TiptapNode> };

// A transaction with this key and some of these changes the view.
export const SECTION_VIEW = new PluginKey<SectionView>("sectionView");
