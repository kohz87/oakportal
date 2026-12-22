import { z } from "zod";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { findNodeProblem } from "./find-node-problem";
import { OAK_SECTION, type SectionAttrs } from "./oak-node-schemas";
import { storableJsonSchema } from "./storable-json-schema";

export type SectionNode = TiptapNode & { type: typeof OAK_SECTION; attrs: SectionAttrs };

// A whole document or template as the editor sends it: sections only at the top level, each with its own id. One without sections is
// valid too (it counts as a single required section). The parsed value is the very object that was given.
export const sectionedDocSchema = storableJsonSchema.pipe(
  z.custom<TiptapNode & { type: "doc" }>((value) => (value as { type?: unknown } | null)?.type === "doc", "This is not a document.").superRefine((doc, ctx) => {
    const problem = findNodeProblem(doc, "children");
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  }),
);

// One section on its own, as it is parked or used as a repeat's pattern.
export const sectionNodeSchema = storableJsonSchema.pipe(
  z.custom<SectionNode>((value) => (value as { type?: unknown } | null)?.type === OAK_SECTION, "This is not a section.").superRefine((node, ctx) => {
    const problem = findNodeProblem(node, "root");
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  }),
);
