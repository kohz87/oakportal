import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A live document: its text, which holds only the keys of its fields, and the values, sections and people behind it.
export type LiveDocument = { doc: TiptapNode; state: LiveState };
