import { z } from "zod";

const LABEL = z.string().trim().min(1).max(2000);
const flags = {
  origin: z.number().int().min(0).nullable(),
  // The stored value the row came from, so a panel opened before another save is refused instead of re-pointed.
  originValue: z.string().max(2000).nullable().optional(),
  label: LABEL,
  defaultSelected: z.boolean(),
  requiredSelected: z.boolean(),
  allowTextInput: z.boolean(),
  textInputLabel: z.string().trim().max(500).nullable(),
  tooltipText: z.string().trim().max(2000).nullable(),
  bodyHtml: z.string().trim().max(20000).nullable(),
  childSelectionMode: z.enum(["single", "multiple"]),
};

// A nested choice: the same flags, and no further nesting (one level only).
// The editor sends every row with a children list, so a child may carry an empty one; a child with nested choices is refused.
const childRowSchema = z.object({ ...flags, children: z.array(z.never()).max(0).optional() }).strict();

// The option rows the builder sends for one question. Up to 500 rows, each with up to 100 nested choices.
export const optionRowsSchema = z.array(z.object({ ...flags, children: z.array(childRowSchema).max(100), openedChildren: z.array(z.string().max(2000)).max(100).optional() }).strict()).max(500);
