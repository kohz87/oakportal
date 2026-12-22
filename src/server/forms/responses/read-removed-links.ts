import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

export type LinkKind = "company" | "contact";

export type RemovedLinks = Partial<Record<LinkKind, string>>;

// The records a person removed from a response (metadata.removedLinks: { company?: id, contact?: id }). The intake item's or
// the personal link's record is not shown while it is that same record; a different one linked later shows again.
export function readRemovedLinks(metadata: unknown): RemovedLinks {
  const stored = asJsonRecord(asJsonRecord(metadata).removedLinks);
  const removed: RemovedLinks = {};
  for (const kind of ["company", "contact"] as const) {
    const id = stored[kind];
    if (typeof id === "string" && id) removed[kind] = id;
  }
  return removed;
}
