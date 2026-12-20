// Turns the wording a person typed or picked in a rule into the stored value, leaf by leaf, through the choice list of the
// question the leaf reads. A leaf that reads a question not on the list keeps its text. Returns a new tree; the input is not changed.
import type { FormFieldType } from "@/generated/prisma/enums";
import { resolveConditionValue } from "./resolve-condition-value";

export function resolveConditionTreeValues(
  condition: unknown,
  controllers: readonly { key: string; type: FormFieldType; options: unknown }[],
): unknown {
  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);
  const byKey = new Map(controllers.map((controller) => [controller.key, controller] as const));
  const compared = ["equals", "not_equals", "contains"];

  const resolveLeaf = (leaf: Record<string, unknown>): Record<string, unknown> => {
    const controller = typeof leaf.fieldKey === "string" ? byKey.get(leaf.fieldKey) : undefined;
    if (!controller) return leaf;
    if (leaf.operator === undefined && typeof leaf.equals === "string") {
      return { ...leaf, equals: resolveConditionValue(controller, leaf.equals) };
    }
    if (typeof leaf.operator === "string" && compared.includes(leaf.operator) && typeof leaf.value === "string") {
      return { ...leaf, value: resolveConditionValue(controller, leaf.value) };
    }
    return leaf;
  };

  const walk = (node: unknown): unknown => {
    if (!isRecord(node)) return node;
    if (Array.isArray(node.rules)) return { ...node, rules: node.rules.map(walk) };
    return resolveLeaf(node);
  };

  return walk(condition);
}
