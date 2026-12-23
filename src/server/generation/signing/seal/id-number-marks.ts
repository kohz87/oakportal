import type { findIdTargets } from "../../id-numbers/find-id-targets";
import { sealPart } from "./seal-part";

// Stands for the ID number behind each record key: a mark of its keyed hash, never of the number, and another one for each person, so that not even two of one number can be told.
export function idNumberMarks(targets: Awaited<ReturnType<typeof findIdTargets>>): Record<string, string> {
  return Object.fromEntries(targets.map(({ key, hash, encrypted }) => [key, sealPart("id number " + key, "", hash ?? encrypted)["id number " + key]!.mark!]));
}
