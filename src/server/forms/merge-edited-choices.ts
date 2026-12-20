// Turns the choice lines typed in the builder into stored choices. A line that matches an existing choice keeps its stored
// entry whole. A single changed line in the same position is a rewording: an imported object keeps its value and every other
// key, so earlier answers and rules still match it. Any other line is a new choice, whose value no kept choice already holds.
// Inputs are not changed.
import { choiceEditorLabel } from "@/server/forms/choice-editor-label";
import type { FieldChoice } from "@/lib/forms/options/field-choice";

export function mergeEditedChoices(lines: readonly string[], entries: readonly FieldChoice[]): unknown[] {
  const used = entries.map(() => false);
  const matched: (number | null)[] = lines.map((line) => {
    const index = entries.findIndex((entry, j) => !used[j] && choiceEditorLabel(entry.label) === line);
    if (index === -1) return null;
    used[index] = true;
    return index;
  });
  const unmatched = lines.flatMap((_, i) => (matched[i] === null ? [i] : []));
  const carryIndex =
    lines.length === entries.length && unmatched.length === 1 && !used[unmatched[0]] ? unmatched[0] : -1;
  const allStrings = entries.every((entry) => typeof entry.stored === "string");
  const taken = new Set(entries.filter((_, j) => used[j] || j === carryIndex).map((entry) => entry.value));
  return lines.map((line, i) => {
    const index = matched[i];
    if (index !== null) return entries[index].stored;
    if (i === carryIndex) {
      const { stored, value } = entries[i];
      if (stored !== null && typeof stored === "object") {
        const own = (stored as { value?: unknown }).value;
        const hasOwn = typeof own === "number" || (typeof own === "string" && own.trim() !== "");
        return { ...stored, ...(hasOwn ? {} : { value }), label: line };
      }
    }
    let fresh = line;
    for (let n = 2; taken.has(fresh); n++) fresh = line + " " + n;
    return allStrings && fresh === line ? line : { label: line, value: fresh };
  });
}
