import { shortHash } from "@/components/shell/short-hash";
import { ownValue } from "@/lib/own-value";
import { printedCauses } from "./printed-causes";
import type { OpenedDocument } from "./setup-types";

const known = new WeakMap<OpenedDocument, string>();

// A few letters that stand for all somebody else has a hand in of what a document prints: the record, the agreement, the wording, the people on record and ID numbers. A saved draft keeps them for each
// document that was seen (seen), so that a change since is noticed when it is opened again. A value typed here instead of the agreement's own prints nothing of it.
export function documentTrace(one: OpenedDocument): string {
  const kept = known.get(one);
  if (kept !== undefined) return kept;
  const isTyped = (part: string) => part.startsWith("agreed ") && ["person", "batch"].includes(ownValue(one.live.state.fields, part.slice("agreed ".length))?.source ?? "");
  const parts = Object.entries({ ...printedCauses(one, one.read ?? {}), ...one.seal }).flatMap(([part, { mark }]) => (isTyped(part) ? [] : [[part, mark] as const]));
  const trace = shortHash(JSON.stringify([...parts, ...Object.entries(one.ids ?? {})].map((pair) => JSON.stringify(pair)).sort()));
  known.set(one, trace);
  return trace;
}
