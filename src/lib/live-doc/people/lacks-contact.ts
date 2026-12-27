import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { listRepeat } from "./list-repeat";

// Whether a representative has neither an email nor a phone number: the page marks both boxes and says so, and that is all. It is no blank: the letter prints nothing there and goes out as it is.
export function lacksContact(list: string, { fields }: Pick<LivePerson, "fields">): boolean {
  return listRepeat(list) === "authorisedRepresentatives" && ["email", "phone"].every((name) => !fields[name]?.value.trim());
}
