import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A standard clause as a resolution prints it. doc is null when it cannot be read, and problem says why.
export type ResolutionClause = { id: string; name: string; doc: TiptapNode | null; placeholders: readonly unknown[]; problem?: string };
