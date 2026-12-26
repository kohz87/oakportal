import { isMaskedId } from "@/lib/templates/is-masked-id";
import { isIdName } from "./is-id-name";
import type { LiveState } from "./live-state-schema";

// Why the parts of a live state do not agree with each other, or null when they do. The shape is checked before this.
export function findLiveStateProblem(state: LiveState): string | null {
  for (const [map, order] of [[state.fields, state.fieldOrder], [state.sections, state.sectionOrder]] as const) {
    if (order.length !== Object.keys(map).length || new Set(order).size !== order.length || !order.every((key) => Object.hasOwn(map, key))) {
      return "The order of the questions or sections does not match them.";
    }
  }
  for (const [id, section] of Object.entries(state.sections)) {
    for (const node of [section.parked, section.pattern]) if (node && node.attrs.id !== id) return "A section that was set aside belongs to another section.";
    if (section.parked?.attrs.use === "required") return "A section that is always on cannot be off.";
  }
  for (const field of Object.values(state.fields)) {
    if (field.idKey && field.value !== "" && !isMaskedId(field.value)) return "An ID number must be stored masked.";
  }
  for (const list of new Set([...Object.keys(state.people), ...Object.keys(state.removedPeople)])) {
    const here = Object.hasOwn(state.people, list) ? (state.people[list] ?? []) : [];
    const removed = Object.hasOwn(state.removedPeople, list) ? (state.removedPeople[list] ?? []) : [];
    const everyone = [...here, ...removed];
    if (new Set(everyone.map((person) => person.key)).size !== everyone.length) return "A person is listed twice.";
    for (const person of everyone) {
      if (Object.values(person.fields).some((field) => field.idKey && field.value !== "" && !isMaskedId(field.value))) return "An ID number must be stored masked.";
      // One somebody typed arrives from the browser as typed; the save masks it before it is stored.
      const open = Object.entries(person.fields).some(([key, field]) => isIdName(key) && field.source !== "person" && field.value !== "" && !isMaskedId(field.value));
      if (person.other && Object.entries(person.fields).some(([key, field]) => isIdName(key) && field.source !== "person")) return "Somebody typed in place of a listed person has none of their ID numbers.";
      if (person.idKey && open) return "An ID number must be stored masked.";
    }
    for (const person of removed) {
      for (const [id, node] of Object.entries(person.parked)) if (node.attrs.id !== id) return "A section that was set aside belongs to another section.";
    }
  }
  return null;
}
