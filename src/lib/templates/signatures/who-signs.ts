import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import type { SignMark } from "./sign-mark";

// Who is asked to sign a document, by whose record they are, in its order: whoever has a line to sign on in it, and nobody else. A name or a date to fill in is none. The page says so of its lists, and every envelope is made by it.
export function whoSigns(places: readonly Pick<SignMark, "field" | "person">[]): ReadonlySet<string> {
  return new Set(places.flatMap(({ field, person }) => (field === "signature" && person ? [personRecordKey(person.key)] : [])));
}
