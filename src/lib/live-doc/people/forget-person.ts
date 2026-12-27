import type { LiveDocument } from "@/lib/live-doc/live-document";
import { removePerson } from "./remove-person";

// The document without any trace of one entry of a list, not even as somebody switched off, so that they can be added anew.
export function forgetPerson(live: LiveDocument, list: string, key: string): LiveDocument {
  const { doc, state } = (live.state.people[list] ?? []).some((one) => one.key === key) ? removePerson(live, list, key) : live;
  return { doc, state: { ...state, removedPeople: { ...state.removedPeople, [list]: (state.removedPeople[list] ?? []).filter((one) => one.key !== key) } } };
}
