import { isRecord } from "@/lib/db/is-record";

// What a draft that was made ready elsewhere (Generate documents) says of its places to sign. placesWaiting: it has no box yet, because nobody was known to sign it; they are placed once,
// when its signers are (placeWaitingFields). placesSuggested: some boxes were put by guess, so somebody has to look at them.
export type PlaceNotes = { placesWaiting: boolean; placesSuggested: boolean };

// boxes: how many the envelope has. A draft Generate documents made before it noted this waits as well while it has none.
export function readPlaceNotes(metadata: unknown, boxes: number): PlaceNotes {
  const note = isRecord(metadata) ? metadata : {};
  const older = "leftByBatch" in note && !("madeByBatch" in note) && !("placesWaiting" in note) && boxes === 0;
  return { placesWaiting: note.placesWaiting === true || older, placesSuggested: note.placesSuggested === true };
}
