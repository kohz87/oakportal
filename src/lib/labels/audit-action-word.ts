import { humanizeEnum } from "./humanize-enum";

// The one word the audit pills show for an action: the last word of the action key, in plain words with a capital
// ("COMPANY_OFFICER_ADDED" is "Added", "VIEW" is "Viewed", "contact_updated" is "Updated").
const PAST: Record<string, string> = { VIEW: "Viewed", CREATE: "Created", SAVE: "Saved", CHANGE: "Changed", UPDATE: "Updated", DELETE: "Deleted" };

export function auditActionWord(action: string): string {
  // Staff were shown the link; whether it was copied is not known. The stored code keeps its old name so old entries still read.
  if (action === "ESIGNING_LINK_COPIED") return "Shown";
  const words = action.split("_").filter(Boolean);
  const word = (words[words.length - 1] ?? action).toUpperCase();
  return word ? (PAST[word] ?? humanizeEnum(word)) : "";
}
