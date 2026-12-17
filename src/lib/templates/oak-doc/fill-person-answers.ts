import { applyPersonAnswers } from "./apply-person-answers";
import { includedPeople } from "./included-people";
import { isCorporateItem as isCorporate } from "./is-corporate-item";
import type { OakDocItem } from "./oak-doc-types";
import type { OakDocPersonAnswerIssue, OakDocPersonAnswers, OakDocPersonField } from "./person-field-types";
import { personKeys } from "./person-keys";
import { resolvePersonAnswers } from "./resolve-person-answers";

// The sections' items with each person's answers to the template's per-person questions added, and what is wrong with the answers.
// A section of picked people (every item has its key) lists them all. Otherwise people are matched by the key their name gives them in
// the section's full list, and a section with some people ticked lists only them.
export function fillPersonAnswers(input: {
  items: Readonly<Record<string, OakDocItem[]>>;
  fields: Readonly<Record<string, readonly OakDocPersonField[]>>;
  answers: Readonly<OakDocPersonAnswers> | undefined;
  shared: Readonly<Record<string, string>>;
}): { items: Record<string, OakDocItem[]>; issues: OakDocPersonAnswerIssue[] } {
  const people: Record<string, { key: string; name: string; corporate?: boolean }[]> = {};
  const kept: Record<string, OakDocItem[]> = { ...input.items };
  for (const section of Object.keys(input.fields)) {
    const list = input.items[section] ?? [];
    const picked = list.length > 0 && list.every((item) => item.key !== undefined);
    const names = list.map((item) => item.person ?? "");
    const keys = picked ? list.map((item) => item.key ?? "") : personKeys(names);
    const everyone = names.map((name, index) => ({ key: keys[index] ?? name, name, corporate: isCorporate(list[index]) }));
    // A person with two holdings is one person to ask.
    const unique = everyone.filter((person, index) => everyone.findIndex((other) => other.key === person.key) === index);
    const chosen = picked ? unique : includedPeople(unique, input.answers?.[section]);
    people[section] = chosen;
    kept[section] = list.flatMap((item, index) => (chosen.some((person) => person.key === keys[index]) ? [{ ...item, key: keys[index] }] : []));
  }
  const resolved = resolvePersonAnswers({ fields: input.fields, people, answers: input.answers, shared: input.shared });
  return { items: applyPersonAnswers(kept, input.fields, resolved.answers), issues: resolved.issues };
}
