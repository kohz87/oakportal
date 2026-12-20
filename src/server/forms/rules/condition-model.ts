// The editable shape of a show or hide rule: one or more groups, each group joins its rules with and/or, and the groups are
// joined with or. Types only: the readers and writers live in their own files.
export type ConditionOperator = "equals" | "not_equals" | "contains" | "is_empty" | "not_empty" | "is_visible" | "is_not_visible";

export interface ConditionRule {
  fieldKey: string;
  operator: ConditionOperator;
  // Text. Operators with no value (is_empty and the rest) keep "".
  value: string;
  // True for Oakportal's own { fieldKey, equals } shape, so it is written back in that shape.
  simple: boolean;
  // The number or yes/no value a stored rule had, so an untouched value is written back as the same type (a strict match
  // would otherwise stop matching). Used only while `value` is still its text.
  typed?: number | boolean;
}

export interface ConditionGroup {
  logic: "and" | "or";
  rules: ConditionRule[];
}

export interface ConditionModel {
  groups: ConditionGroup[];
}
