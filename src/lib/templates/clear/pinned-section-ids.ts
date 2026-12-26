import { isRecord } from "@/lib/db/is-record";

// The sections a Word template has pinned (oakDocPartials), also inside another pin, by id.
export function pinnedSectionIds(json: unknown): string[] {
  const found: string[] = [];
  const open: unknown[] = isRecord(json) && Array.isArray(json.oakDocPartials) ? [...json.oakDocPartials] : [];
  while (open.length > 0) {
    const pin = open.pop();
    if (!isRecord(pin)) continue;
    if (typeof pin.partialId === "string") found.push(pin.partialId);
    if (Array.isArray(pin.nested)) for (const inner of pin.nested) open.push(inner);
  }
  return found;
}
