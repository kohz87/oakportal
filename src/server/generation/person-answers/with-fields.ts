import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";

// These questions and those of more that are not among them yet, each key once.
export function withFields(fields: readonly OakDocPersonField[], more: readonly OakDocPersonField[]): OakDocPersonField[] {
  return [...fields, ...more.filter(({ key }) => !fields.some((known) => known.key === key))];
}
