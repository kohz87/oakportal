import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { personRule } from "./person-rule";
import type { RepeatRow } from "./repeat-row";
import { repeatListTag } from "./repeat-list-tag";

// One printed part: a section or the text between sections, and the person it is printed for (null when it does not repeat).
export type PrintedCopy = { section: SectionAttrs | null; row: RepeatRow | null; blocks: readonly TiptapNode[] };

// The parts a document prints, in order. A section that is off is left out. A repeated one is printed once for each entry of its list that its
// rule per person keeps. Repeated sections of the same list that stand side by side are printed together, person by person: all of the first
// person's, then all of the second's. An off section between them does not part them, text does.
export function listCopies(doc: TiptapNode, decisions: readonly { id: string; on: boolean }[], rowsOf: (section: SectionAttrs) => readonly RepeatRow[]): PrintedCopy[] {
  const on = new Set(decisions.filter((one) => one.on).map((one) => one.id));
  const runs: { tag: string | null; parts: { section: SectionAttrs | null; blocks: readonly TiptapNode[] }[] }[] = [];
  for (const { section, blocks } of listPieces(doc)) {
    const part = { section: section?.attrs ?? null, blocks };
    const tag = part.section && repeatListTag(part.section);
    const last = runs.at(-1);
    if (tag !== null && last?.tag === tag) last.parts.push(part);
    else runs.push({ tag, parts: [part] });
  }
  return runs.flatMap(({ tag, parts }): PrintedCopy[] => {
    const used = parts.filter(({ section }) => section === null || on.has(section.id));
    const first = used[0]?.section;
    if (tag === null || !first) return used.map((part) => ({ ...part, row: null }));
    return rowsOf(first).flatMap((row) =>
      used.flatMap((part) => {
        const rule = part.section && personRule(part.section);
        const holds = !rule || evaluateCondition({ field: rule.field, operator: rule.op, ...(rule.op === "truthy" ? {} : { value: rule.value }) }, row.values);
        return holds ? [{ ...part, row }] : [];
      }),
    );
  });
}
