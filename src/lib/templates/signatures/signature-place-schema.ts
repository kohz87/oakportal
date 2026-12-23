import { z } from "zod";
import { isLayoutNode } from "@/lib/templates/agreement/is-layout-node";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

const lineSchema = z.custom<TiptapNode>(
  (value) => isLayoutNode(value, ["paragraph"]) && ((value as TiptapNode).content ?? []).length === 1 && /^(?:_{1,200}|\u00a0)$/.test((value as TiptapNode).content![0]!.text ?? ""),
  "The line of this signature block is not valid.",
);

// Where the line to sign on stands in a template made from a Word file: line is its paragraph, with a line of underscores or, where the file shows nothing, a hard space. above and below: how much room there is to sign beside it,
// in points. That room is there already, as blank lines or the height of a table row; the box to sign in reaches over it.
export const signaturePlaceSchema = z.strictObject({ line: lineSchema, above: z.number().min(0).max(60), below: z.number().min(0).max(100) });

export type SignaturePlace = z.infer<typeof signaturePlaceSchema>;
