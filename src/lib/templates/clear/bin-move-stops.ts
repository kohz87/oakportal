import { namesInShort } from "./names-in-short";
import type { ClearFacts, RecordIds } from "./clear-types";

export type BinMoveStop = { text: string; links: { label: string; href: string }[] };

// Why these cannot go to the recycle bin together, in plain words with where to go: an automation that is on makes one of the templates, or something that stays prints one of the
// sections. None when they can.
export function binMoveStops(facts: ClearFacts, ids: RecordIds): BinMoveStop[] {
  const stops: BinMoveStop[] = [];
  const on = facts.automations.filter((one) => one.on && ids.templateIds.includes(one.templateId));
  if (on.length > 0) {
    const named = on.filter((one) => one.name !== null);
    const who = named.length > 0 ? namesInShort(named.map((one) => one.name!)) : on.length === 1 ? "An automation" : on.length + " automations";
    const which = namesInShort(on.map((one) => facts.templates.find((template) => template.id === one.templateId)?.name ?? "a template"));
    const several = new Set(on.map((one) => one.id)).size > 1;
    stops.push({
      text: who + (several ? " are on and use " : " is on and uses ") + which + ". Pause " + (several ? "them" : "it") + " or choose another template there first.",
      links: named.map((one) => ({ label: one.name!, href: "/automations/" + one.id })),
    });
  }
  for (const id of ids.sectionIds) {
    const section = facts.sections.find((one) => one.id === id);
    if (!section) continue;
    const users = facts.templates.filter((one) => !ids.templateIds.includes(one.id) && one.prints.includes(id));
    const around = facts.sections.filter((one) => one.id !== id && !ids.sectionIds.includes(one.id) && one.prints.includes(id));
    if (section.scopeOf.length > 0) stops.push({ text: section.name + " is the scope of work of " + namesInShort(section.scopeOf) + ". Choose another scope there first.", links: [{ label: "Services", href: "/setup/catalog" }] });
    else if (users.length > 0) stops.push({ text: section.name + " is used in " + namesInShort(users.map((one) => one.name)) + ". Take it out of " + (users.length === 1 ? "that template" : "those templates") + " first.", links: users.map((one) => ({ label: one.name, href: "/setup/templates/" + one.id })) });
    else if (around.length > 0) stops.push({ text: section.name + " is inside " + namesInShort(around.map((one) => one.name)) + ". Take it out there first.", links: around.map((one) => ({ label: one.name, href: "/setup/sections/" + one.id })) });
  }
  return stops;
}
