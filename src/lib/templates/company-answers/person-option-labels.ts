import type { CompanyPerson } from "./company-answer-types";

// What each person's line reads, by key: the name, with what tells them apart when somebody else has the same name. Two lines are never the
// same: a repeat that nothing on record tells apart is numbered.
export function personOptionLabels(people: readonly Pick<CompanyPerson, "key" | "name" | "detail" | "corporate">[]): Map<string, string> {
  const labels = new Map<string, string>();
  const used = new Set<string>();
  for (const person of people) {
    if (labels.has(person.key)) continue;
    const base = person.name + (person.detail ? " · " + person.detail : "") + (person.corporate ? " (company)" : "");
    let label = base;
    for (let n = 2; used.has(label); n += 1) label = base + " (" + n + ")";
    used.add(label);
    labels.set(person.key, label);
  }
  return labels;
}
