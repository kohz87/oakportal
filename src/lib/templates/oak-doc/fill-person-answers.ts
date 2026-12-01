import { applyPersonAnswers } from "./apply-person-answers";
import { includedPeople } from "./included-people";
import type { OakDocItem } from "./oak-doc-types";
import type { OakDocPersonAnswerIssue, OakDocPersonAnswers, OakDocPersonField } from "./person-field-types";
import { personKeys } from "./person-keys";
import { resolvePersonAnswers } from "./resolve-person-answers";

// The sections' items with each person's answers to the template's per-person questions added, and what is wrong with the answers.
// People are matched by the key their name gives them in the section's full list. A section with some people ticked lists only them.
export function fillPersonAnswers(input: {
  items: Readonly<Record<string, OakDocItem[]>>;
  fields: Readonly<Record<string, readonly OakDocPersonField[]>>;
  answers: Readonly<OakDocPersonAnswers> | undefined;
  shared: Readonly<Record<string, string>>;
}): { items: Record<string, OakDocItem[]>; issues: OakDocPersonAnswerIssue[] } {
  const people: Record<string, { key: string; name: string }[]> = {};
  const kept: Record<string, OakDocItem[]> = { ...input.items };
  for (const section of Object.keys(input.fields)) {
    const names = (input.items[section] ?? []).map((item) => item.person ?? "");
    const keys = personKeys(names);
    const everyone = names.map((name, index) => ({ key: keys[index] ?? name, name }));
    const chosen = includedPeople(everyone, input.answers?.[section]);
    people[section] = chosen;
    kept[section] = (input.items[section] ?? []).flatMap((item, index) => (chosen.some((person) => person.key === keys[index]) ? [{ ...item, key: keys[index] }] : []));
  }
  const resolved = resolvePersonAnswers({ fields: input.fields, people, answers: input.answers, shared: input.shared });
  return { items: applyPersonAnswers(kept, input.fields, resolved.answers), issues: resolved.issues };
}
