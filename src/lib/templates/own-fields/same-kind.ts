import { OPTION_TYPES, type FieldSpec } from "@/lib/templates/fields/field-spec";

type Kind = Pick<FieldSpec, "type" | "choices">;

// Whether one answer can stand for both: they ask for the same thing, and what can be chosen is the same.
export function sameKind(one: Kind, other: Kind): boolean {
  const said = ({ type, choices }: Kind) => JSON.stringify([type, OPTION_TYPES.includes(type) ? choices.map(({ value }) => value) : []]);
  return said(one) === said(other);
}
