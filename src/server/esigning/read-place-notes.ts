import { isRecord } from "@/lib/db/is-record";

// What a draft that was made ready elsewhere (Generate documents) says of its places to sign. placesWaiting: it has no box yet, because nobody was known to sign it; they are placed once,
// when its signers are (placeWaitingFields). placesSuggested: some boxes were put by guess, so somebody has to look at them.
export type PlaceNotes = { placesWaiting: boolean; placesSuggested: boolean };

export function readPlaceNotes(metadata: unknown): PlaceNotes {
  const note = isRecord(metadata) ? metadata : {};
  return { placesWaiting: note.placesWaiting === true, placesSuggested: note.placesSuggested === true };
}
