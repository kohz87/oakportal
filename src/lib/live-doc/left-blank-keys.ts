import { isToldWhenEmpty } from "@/lib/templates/empty-details/is-told-when-empty";
import { listLiveFields } from "./list-live-fields";
import type { LiveDocument } from "./live-document";
import { liveFieldKey } from "./live-field-key";
import { readLiveField } from "./read-live-field";

// The names of the details of people that are empty in the text and print nothing, each once: nobody has to fill them, so they are told and never keep the document from being finalised. What has to be filled is in
// blank-keys.ts.
export function leftBlankKeys(live: LiveDocument): string[] {
  const empty = listLiveFields(live).filter((attrs) => {
    const field = readLiveField(live.state, attrs);
    return field?.mayBeBlank && field.value.trim() === "";
  });
  return [...new Set(empty.map(liveFieldKey))].filter(isToldWhenEmpty);
}
