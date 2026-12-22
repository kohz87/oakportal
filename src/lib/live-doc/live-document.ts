import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveState } from "./live-state-schema";

// A made document whose fields and sections still work: its text, which holds only the keys of the fields, and their values. The sections that
// are on stand in the text in the order of state.sectionOrder; the others are parked in the state.
export type LiveDocument = { doc: TiptapNode; state: LiveState };
