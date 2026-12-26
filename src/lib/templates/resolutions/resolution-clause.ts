import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A standard clause as a resolution prints it. doc is null when it cannot be read, and problem says why. reference: the name a template can link to it by ({{> name}}); a Word file has none.
export type ResolutionClause = { id: string; name: string; reference?: string; doc: TiptapNode | null; placeholders: readonly unknown[]; problem?: string };
