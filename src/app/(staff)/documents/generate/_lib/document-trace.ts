import { shortHash } from "@/components/shell/short-hash";
import { shownText } from "@/lib/live-doc/shown-text";
import { ownValue } from "@/lib/own-value";
import { printedText } from "./printed-text";
import type { OpenedDocument } from "./setup-types";

const known = new WeakMap<OpenedDocument, string>();

// A few letters that a saved draft keeps for each document that was seen (seen), so that a change since is noticed when it is opened again (isMovedSince): what it prints, and all somebody else has a hand
// in of what it was read from, such as the record, the agreement and the wording. ID numbers and the seal of a Word file count for both, as in documentView. A value typed here instead of the agreement's own prints nothing of it.
export function documentTrace(one: OpenedDocument): string {
  const kept = known.get(one);
  if (kept !== undefined) return kept;
  const isTyped = (part: string) => part.startsWith("agreed ") && ["person", "batch"].includes(ownValue(one.live.state.fields, part.slice("agreed ".length))?.source ?? "");
  const seal = [...Object.entries({ ...one.seal }).map(([part, { mark }]) => ["seal", part, mark]), ...Object.entries(one.ids ?? {}).map((pair) => ["id", ...pair])];
  const causes = Object.entries(one.read ?? {}).flatMap(([part, { mark }]) => (isTyped(part) ? [] : [[part, mark]]));
  const shown = !one.word ? printedText(one.live) : one.seal === null ? shownText(one.live) : "";
  const hash = (parts: unknown[]) => shortHash(JSON.stringify(parts.map((part) => JSON.stringify(part)).sort()));
  const trace = hash([...seal, shown]) + "." + hash([...seal, ...causes]);
  known.set(one, trace);
  return trace;
}
