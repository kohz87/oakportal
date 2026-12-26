import { arrangeIds } from "@/lib/templates/sections/arrange-ids";
import { missingSections } from "./missing-sections";

// The order somebody gave the sections of a document (next), with those that cannot be put in now still in it: each stays after the one it stood after. was: the order before; here: the sections the
// page showed then.
export function orderWithMissing(was: readonly string[], here: readonly string[], next: readonly string[]): string[] {
  const missing = new Set(missingSections(was, here));
  const there = was.filter((id) => missing.has(id) || next.includes(id));
  return missing.size === 0 ? [...next] : arrangeIds([...there, ...next.filter((id) => !there.includes(id))], next);
}
