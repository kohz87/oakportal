import { OPTION_TYPES, type FieldSpec } from "@/lib/templates/fields/field-spec";
import type { FieldSetting } from "@/lib/templates/fields/merge-field-settings";
import type { ComposePick, ComposeSource } from "./compose-types";
import { findPiece } from "./find-piece";

// One question that the picked parts ask in different ways, and each way with the templates that ask it so. A way is chosen by the id of
// any of them.
export type QuestionConflict = { key: string; label: string; ways: { templateIds: string[]; spec: FieldSpec; templates: string[] }[] };

// The questions of the picked parts put together: the type each keeps, and the ones asked in different ways. chosen gives the template whose
// way is used, by question; a conflict without a valid choice is in open, and nothing may be made while there is one. A type that was only
// worked out from the question's name is not stored, unless it was chosen.
export function mergeQuestions(sources: readonly ComposeSource[], picks: readonly ComposePick[], chosen: ReadonlyMap<string, string>): { conflicts: QuestionConflict[]; open: QuestionConflict[]; settings: FieldSetting[] } {
  const asked = new Map<string, Map<string, QuestionConflict["ways"][number]>>();
  for (const pick of picks) {
    const found = findPiece(sources, pick);
    for (const spec of found?.piece.fields ?? []) {
      const ways = asked.get(spec.key) ?? new Map<string, QuestionConflict["ways"][number]>();
      asked.set(spec.key, ways);
      const sort = JSON.stringify([spec.type, spec.choices.map((choice) => choice.value).sort()]);
      const way = ways.get(sort) ?? { templateIds: [], spec, templates: [] };
      // A type a person set is kept over the same type worked out from the name.
      if (way.spec.source === "inferred") way.spec = spec;
      if (!way.templateIds.includes(pick.templateId)) {
        way.templateIds.push(pick.templateId);
        way.templates.push(found!.source.name);
      }
      ways.set(sort, way);
    }
  }
  const conflicts: QuestionConflict[] = [];
  const open: QuestionConflict[] = [];
  const settings: FieldSetting[] = [];
  for (const [key, found] of asked) {
    const ways = [...found.values()];
    const clash = ways.length > 1;
    const way = clash ? ways.find((one) => one.templateIds.includes(chosen.get(key) ?? "")) : ways[0];
    if (clash) conflicts.push({ key, label: ways[0]!.spec.label, ways });
    if (!way) open.push(conflicts.at(-1)!);
    else if (clash || way.spec.source !== "inferred") {
      const { type, choices } = way.spec;
      settings.push({ key, valueType: type, options: OPTION_TYPES.includes(type) ? choices.map((choice) => choice.value) : [] });
    }
  }
  return { conflicts, open, settings };
}
