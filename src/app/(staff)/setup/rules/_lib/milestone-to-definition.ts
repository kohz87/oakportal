import { buildSimpleExpression } from "./build-simple-expression";
import type { MilestoneDraft } from "./milestone-draft";
import { parseExpressionJson } from "./parse-expression-json";

// One milestone in the stored definition shape. The error text says why the date rule could not be read.
export function milestoneToDefinition(draft: MilestoneDraft, index: number): { milestone: Record<string, unknown>; error: string | null } {
  let expression: unknown = null;
  let error: string | null = null;
  if (draft.mode === "json") {
    const parsed = parseExpressionJson(draft.json);
    if (parsed.ok) expression = parsed.value;
    else error = "The date rule is not valid JSON.";
  } else {
    const built = buildSimpleExpression(draft.simple);
    if (built) expression = built;
    else error = "Check the numbers in the date rule.";
  }
  return {
    error,
    milestone: {
      key: draft.key.trim(),
      name: draft.name.trim(),
      description: draft.description.trim() || null,
      type: draft.type,
      generationMode: "ONCE_PER_CYCLE",
      expression,
      businessDayAdjustment: draft.businessDayAdjustment,
      displayOrder: index,
      isActive: draft.isActive,
    },
  };
}
