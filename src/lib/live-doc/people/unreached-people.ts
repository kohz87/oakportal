import type { LiveDocument } from "@/lib/live-doc/live-document";
import { listLiveFields } from "@/lib/live-doc/list-live-fields";
import { lacksContact } from "./lacks-contact";

const REACHED_BY: ReadonlySet<string> = new Set(["email", "phone", "phoneAfterEmail"]);

// The representatives whose email or phone number the text prints and who have neither, each once by list and key. Their boxes are orange, and the document says so (openPoints), though it may go as it is.
export function unreachedPeople(live: LiveDocument): { list: string; key: string; name: string }[] {
  const shown = new Set(listLiveFields(live).flatMap(({ key, person }) => (person && REACHED_BY.has(key) ? [person.list + " " + person.key] : [])));
  return Object.entries(live.state.people).flatMap(([list, people]) =>
    people.flatMap((one) => (shown.has(list + " " + one.key) && lacksContact(list, one) ? [{ list, key: one.key, name: one.fields.name?.value.trim() || "Somebody" }] : [])),
  );
}
