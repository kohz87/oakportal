import { personFieldLabel } from "./person-field-label";

// A section of people in plain words: "repeat.directors" is "Directors", "repeat.contacts.corporate-secretary-to-be-appointed" is
// "Corporate secretary to be appointed", "repeat.officers.secretary" is "Secretary".
export function personSectionLabel(tag: string): string {
  const rest = tag.replace(/^repeat\./, "");
  const [head = "", ...more] = rest.split(".");
  if (more.length === 0) return head === "authorisedRepresentatives" ? "Authorised representatives" : personFieldLabel(head);
  return personFieldLabel(more.join(" ").replace(/[-+]/g, " "));
}
