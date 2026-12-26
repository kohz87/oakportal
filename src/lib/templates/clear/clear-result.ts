import type { ClearFacts, ClearSection, ClearTemplate, RecordIds } from "./clear-types";

export type ClearResult = {
  templates: { go: ClearTemplate[]; stay: ClearTemplate[] };
  sections: { go: ClearSection[]; stay: ClearSection[] };
  /** Why a section stays that nobody ticked, by id. */
  because: Record<string, string>;
  presets: ClearFacts["presets"];
  drafts: number;
  automations: ClearFacts["automations"];
  runs: number;
};

// What goes when only these are kept. Everything locked stays, ticked or not, and so does every section that something staying prints. The page and the server work it out with
// this one function.
export function clearResult(facts: ClearFacts, keep: RecordIds): ClearResult {
  const templates = { go: [] as ClearTemplate[], stay: [] as ClearTemplate[] };
  for (const one of facts.templates) (one.lock !== null || keep.templateIds.includes(one.id) ? templates.stay : templates.go).push(one);
  const because: Record<string, string> = {};
  const held = new Set<string>();
  const hold = (id: string, why: string | null) => {
    held.add(id);
    if (why !== null && because[id] === undefined) because[id] = why;
  };
  for (const section of facts.sections) if (section.lock !== null) hold(section.id, section.lock);
  for (const template of templates.stay) for (const id of template.prints) hold(id, "Printed by " + template.name);
  for (const section of facts.sections) if (keep.sectionIds.includes(section.id)) hold(section.id, null);
  // prints reaches however deep, so one round is enough.
  for (const section of facts.sections) if (held.has(section.id)) for (const id of section.prints) if (id !== section.id) hold(id, "Inside " + section.name);
  const going = new Set(templates.go.map((one) => one.id));
  return {
    templates,
    sections: { go: facts.sections.filter((one) => !held.has(one.id)), stay: facts.sections.filter((one) => held.has(one.id)) },
    because,
    presets: facts.presets.filter((preset) => preset.templateIds.some((id) => going.has(id))),
    drafts: facts.drafts.filter((ids) => ids.some((id) => going.has(id))).length,
    automations: facts.automations.filter((one) => going.has(one.templateId)),
    runs: facts.runs.filter((id) => going.has(id)).length,
  };
}
