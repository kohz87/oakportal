import type { SectionDecision } from "./decide-sections";
import type { FieldUse } from "./fields-by-section";

// What one document needs, given which of its sections are on. printed: the fields in its text; one of these without a value is a marked
// blank. asked: those, and the fields whose rule still decides a section. A section somebody ticked no longer reads its rule. A field
// that only an off section uses is in neither, so it is not asked and never blocks.
export function fieldsInUse(uses: readonly FieldUse[], decisions: readonly Pick<SectionDecision, "id" | "on" | "by">[]): { printed: string[]; asked: string[] } {
  const on = new Set(decisions.filter((one) => one.on).map((one) => one.id));
  const open = new Set(decisions.filter((one) => one.by === "rule" || one.by === "default").map((one) => one.id));
  const isPrinted = (use: FieldUse) => use.always || use.sections.some((id) => on.has(id));
  return {
    printed: uses.filter(isPrinted).map((use) => use.key),
    asked: uses.filter((use) => isPrinted(use) || use.decides.some((id) => open.has(id))).map((use) => use.key),
  };
}
