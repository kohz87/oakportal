import { buildSimpleExpression } from "./build-simple-expression";
import type { ExpressionMode, MilestoneDraft } from "./milestone-draft";
import { parseExpressionJson } from "./parse-expression-json";
import { simpleExpressionFrom } from "./simple-expression-from";

// Moves a milestone between the simple fields and the JSON editor, keeping the rule where it can.
export function switchExpressionMode(draft: MilestoneDraft, mode: ExpressionMode): MilestoneDraft {
  if (mode === draft.mode) return draft;
  if (mode === "json") {
    const built = buildSimpleExpression(draft.simple);
    return { ...draft, mode, json: built ? JSON.stringify(built, null, 2) : draft.json };
  }
  const parsed = parseExpressionJson(draft.json);
  const simple = parsed.ok ? simpleExpressionFrom(parsed.value) : null;
  return { ...draft, mode, simple: simple ?? draft.simple };
}
