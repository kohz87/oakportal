// The show or hide rule a client may send with a question: Oakportal's { fieldKey, equals } shape, or an and/or group of up to
// 25 such leaves, nested at most four group levels deep, with at most 25 leaves in all. Strings are capped at 2000 characters.
import { z } from "zod";

const OPERATORS = ["equals", "not_equals", "contains", "is_empty", "not_empty", "is_visible", "is_not_visible"] as const;
const MAX_TEXT = 2000;
const MAX_DEPTH = 4;
const MAX_RULES_PER_GROUP = 25;
const MAX_LEAVES = 25;

const leafSchema = z
  .strictObject({
    fieldKey: z.string().min(1).max(64),
    operator: z.enum(OPERATORS).optional(),
    equals: z.string().max(MAX_TEXT).optional(),
    value: z.union([z.string().max(MAX_TEXT), z.number(), z.boolean()]).optional(),
  })
  .refine((leaf) => leaf.operator !== undefined || leaf.equals !== undefined, {
    message: "A condition needs an operator or an equals value.",
  });

type Node = z.infer<typeof leafSchema> | { logic: "and" | "or"; rules: Node[] };

const nodeSchema: z.ZodType<Node> = z.lazy(() =>
  z.union([
    z.strictObject({
      logic: z.enum(["and", "or"]),
      rules: z.array(nodeSchema).min(1).max(MAX_RULES_PER_GROUP),
    }),
    leafSchema,
  ]),
);

// Counts the group levels (the root group is level 1) and the leaves of a checked tree.
function measure(node: Node, level: number): { depth: number; leaves: number } {
  if (!("rules" in node)) return { depth: level - 1, leaves: 1 };
  let depth = level;
  let leaves = 0;
  for (const child of node.rules) {
    const inner = measure(child, level + 1);
    depth = Math.max(depth, inner.depth);
    leaves += inner.leaves;
  }
  return { depth, leaves };
}

export const conditionInputSchema = z
  .union([z.null(), nodeSchema])
  .superRefine((condition, ctx) => {
    if (condition === null) return;
    const { depth, leaves } = measure(condition, 1);
    if (depth > MAX_DEPTH) ctx.addIssue({ code: "custom", message: "A condition can nest at most four groups deep." });
    if (leaves > MAX_LEAVES) ctx.addIssue({ code: "custom", message: "A condition can have at most 25 rules." });
  });
