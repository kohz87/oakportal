import { asRecord } from "./as-record";
import { readLinkMarker } from "./read-link-marker";

// Which sides of an intake item are this step's own to fill in: it set the link, and no person has changed it since. A company taken
// from the contact also stops being the step's once a person changes the contact after it was linked: it was found through somebody else.
export function ownedSides(changes: unknown, effectKey: string, companyFollowsContact: boolean): { contact: boolean; company: boolean } {
  const byPerson = asRecord(asRecord(changes)?.linkChangedByPerson);
  const owns = (side: "contact" | "company") => readLinkMarker(changes, side) === effectKey && byPerson?.[side] !== true;
  return {
    contact: owns("contact"),
    company: owns("company") && !(companyFollowsContact && asRecord(changes)?.contactChangedAfterCompanyLink === true),
  };
}
