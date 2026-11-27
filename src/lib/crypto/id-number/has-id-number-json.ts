import { collectIdNumberStrings } from "./collect-id-number-strings";

// True when any string inside the JSON value holds an NRIC/FIN-shaped number (so a display of it would be masked).
export function hasIdNumberJson(value: unknown): boolean {
  return collectIdNumberStrings(value).length > 0;
}
