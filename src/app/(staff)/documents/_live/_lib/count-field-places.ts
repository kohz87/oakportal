import type { LiveDocument } from "@/lib/live-doc/live-document";
import { listLiveFields } from "@/lib/live-doc/list-live-fields";
import { sameJson } from "@/lib/live-doc/same-json";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";

// How many times the text shows this field, of the same person when it is a listed person's.
export function countFieldPlaces(live: LiveDocument, attrs: FieldAttrs): number {
  return listLiveFields(live).filter((one) => sameJson(one, attrs)).length;
}
