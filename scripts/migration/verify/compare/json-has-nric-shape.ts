import { hasNricShape } from "../../migrate/transform/has-nric-shape";
import { stableJson } from "./stable-json";

// True when any string inside a JSON value looks like an NRIC/FIN number.
export function jsonHasNricShape(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  return hasNricShape(stableJson(value));
}
