// Lists the leaves of a show or hide rule that compare against an empty answer, as "key|operator" text (a key may repeat).
// Empty-check and visibility operators need no answer and are not listed. A tree that is not a rule lists nothing.
export function listBlankConditionAnswers(condition: unknown): string[] {
  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (!isRecord(node)) return;
    if (Array.isArray(node.rules)) {
      node.rules.forEach(walk);
      return;
    }
    if (typeof node.fieldKey !== "string") return;
    if (node.operator === undefined && node.equals === "") out.push(node.fieldKey + "|equals");
    else if (typeof node.operator === "string" && ["equals", "not_equals", "contains"].includes(node.operator) && (node.value === "" || node.value === undefined)) {
      out.push(node.fieldKey + "|" + node.operator);
    }
  };
  walk(condition);
  return out;
}
