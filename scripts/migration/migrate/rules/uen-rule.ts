import { normalizeUen } from "../transform/normalize-uen";
import type { FieldRule } from "../engine/types";

export function uenRule(field: string): FieldRule {
  return { to: field, transform: (value) => normalizeUen(value) };
}
