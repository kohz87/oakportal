import { HIDDEN_CONTACT_VALUE } from "./hidden-contact-value";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import type { LivePerson, LiveSection } from "./live-state-schema";
import type { TypedIds } from "./mask-typed-ids";
import { sameJson } from "./same-json";

type Value = { value: string; source: string; idKey?: string | null };

// The page a person made their documents from (shown), told in the terms of the document the server makes from the same answers (made): each
// value that reads the same is the server's own, with its source and owner, and only one that was typed may read otherwise. changed names
// what reads otherwise without anybody having typed it: the record or a template changed after the page was read, and nothing may be made then.
export function alignLive(made: LiveDocument, shown: LiveDocument, typedIds: TypedIds): { live: LiveDocument; changed: string[] } {
  const changed: string[] = [];
  const settle = <T extends Value>(was: T, now: T | undefined, name: string): T => {
    const typedId = was.idKey ? typedIds[was.idKey] : undefined;
    if (!now || now.value === HIDDEN_CONTACT_VALUE || now.value.trim() === was.value.trim() || (typedId !== undefined && now.value.trim() === typedId)) return was;
    if (now.source !== "person") changed.push(name);
    return { ...was, value: now.value, source: now.source, idKey: now.idKey, ...("sourceNote" in was ? { sourceNote: null } : {}) };
  };
  const person = (was: LivePerson, now: LivePerson | undefined): LivePerson => ({
    ...was,
    ...(now?.other ? { other: now.other } : {}),
    fields: Object.fromEntries(Object.entries(was.fields).map(([key, field]) => [key, settle(field, now?.fields[key], (was.fields.name?.value || "A person") + ": " + key.replace(/^item\./, ""))])),
  });
  const titles = new Map(liveSectionNodes(made).map(({ attrs }) => [attrs.id, attrs.title || "a section"]));
  const people = Object.entries(made.state.people).map(([list, rows]) => {
    const now = shown.state.people[list] ?? [];
    if (rows.map((one) => one.key).join() !== now.map((one) => one.key).join()) changed.push("who is listed");
    return [list, rows.map((one) => person(one, now.find((other) => other.key === one.key)))] as const;
  });
  // Whoever was taken out goes along with what was written about them; nothing of theirs prints.
  const removedPeople = Object.entries(made.state.removedPeople).map(([list, rows]) => {
    const taken = shown.state.removedPeople[list] ?? [];
    return [list, rows.map(({ parked, ...one }) => {
      const now = taken.find((other) => other.key === one.key);
      const fields = Object.fromEntries(Object.entries(one.fields).map(([key, field]) => [key, now?.fields[key]?.source === "person" ? now.fields[key] : field]));
      return { ...one, ...(now?.other ? { other: now.other } : {}), fields, parked: Object.fromEntries(Object.entries(parked).map(([id, copy]) => [id, { ...copy, content: (now?.parked[id] ?? copy).content }])) };
    })] as const;
  });
  const sections = Object.entries(shown.state.sections).map(([id, now]): readonly [string, LiveSection] => {
    const was = made.state.sections[id];
    if (!was) return [id, now];
    if (was.on !== now.on) changed.push(titles.get(id) ?? "a section");
    return [id, was.on === now.on ? ({ ...now, by: was.by, pattern: was.pattern } as LiveSection) : now];
  });
  if (!sameJson(made.state.agreement ?? null, shown.state.agreement ?? null)) changed.push("the service agreement");
  const { fields, ...rest } = made.state;
  return {
    live: {
      doc: shown.doc,
      state: {
        ...rest,
        fields: Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, settle(field, Object.hasOwn(shown.state.fields, key) ? shown.state.fields[key] : undefined, field.label)])),
        people: Object.fromEntries(people),
        removedPeople: Object.fromEntries(removedPeople),
        sections: Object.fromEntries(sections),
        sectionOrder: shown.state.sectionOrder,
        ...(shown.state.peopleOrder ? { peopleOrder: shown.state.peopleOrder } : {}),
      },
    },
    changed: [...new Set(changed)],
  };
}
