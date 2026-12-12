import { evaluateFieldRule } from "./evaluate-field-rule";

export interface RuleField {
  key: string;
  type: string;
  inputType?: string | null;
  condition?: unknown;
}

// Removes the answers of questions that are hidden by their rules, repeating until nothing changes (a rule can hang off
// an answer that was just removed). Returns a copy, never the input, plus the keys that are hidden. Follows Oakcloud's
// pruneHiddenConditionalAnswers: a section whose start is hidden hides everything up to its end, and an end's rule is ignored.
// Not ported: Oakcloud judges the questions inside a shown section row by row. Here a section is one row, which is what the
// page posts today; storing several rows needs that per-row branch first, or a rule would compare against the whole list.
export function pruneHiddenAnswers<T extends Record<string, unknown>>(
  fields: readonly RuleField[],
  answers: T,
): { answers: Record<string, unknown>; hidden: Set<string> } {
  const isRepeatStart = (field: RuleField) => field.type === "PAGE_BREAK" && field.inputType === "repeat_start";
  const isRepeatEnd = (field: RuleField) => field.type === "PAGE_BREAK" && field.inputType === "repeat_end";
  const data: Record<string, unknown> = { ...answers };
  let hidden = new Set<string>();

  for (let pass = 0; pass < fields.length + 1; pass += 1) {
    hidden = new Set<string>();
    let changed = false;
    const hide = (key: string) => {
      hidden.add(key);
      if (Object.hasOwn(data, key)) {
        delete data[key];
        changed = true;
      }
    };

    for (let index = 0; index < fields.length; index += 1) {
      const field = fields[index];
      if (isRepeatStart(field)) {
        if (evaluateFieldRule(field.condition, data, fields)) continue;
        let last = index + 1;
        while (last < fields.length && !isRepeatEnd(fields[last])) last += 1;
        const stop = Math.min(last, fields.length - 1);
        for (let inside = index; inside <= stop; inside += 1) hide(fields[inside].key);
        index = stop;
        continue;
      }
      if (isRepeatEnd(field)) continue;
      if (!evaluateFieldRule(field.condition, data, fields)) hide(field.key);
    }

    if (!changed) break;
  }

  return { answers: data, hidden };
}
