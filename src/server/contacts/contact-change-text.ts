import { humanizeEnum } from "@/lib/labels/humanize-enum";

type Shown = { fullName: string; contactType: string; nationality: string | null; identificationType: string | null };

const MAX_SHOWN = 60;

// What an edit changed, for the contact's audit line: "Name: Old name → New name; Nationality: not set → Singapore". Only the fields
// that really changed are listed. The ID number is never shown, only that it changed. Empty when nothing visible changed.
export function contactChangeText(before: Shown, after: Shown, idNumberChanged: boolean): string {
  const shown = (text: string | null) => (!text ? "not set" : text.length > MAX_SHOWN ? text.slice(0, MAX_SHOWN - 1) + "…" : text);
  const parts: string[] = [];
  if (before.fullName !== after.fullName) parts.push("Name: " + shown(before.fullName) + " → " + shown(after.fullName));
  if (before.contactType !== after.contactType) parts.push("Type: " + humanizeEnum(before.contactType) + " → " + humanizeEnum(after.contactType));
  if ((before.nationality ?? "") !== (after.nationality ?? "")) parts.push("Nationality: " + shown(before.nationality) + " → " + shown(after.nationality));
  if ((before.identificationType ?? "") !== (after.identificationType ?? "")) {
    parts.push("ID type: " + (before.identificationType ? humanizeEnum(before.identificationType) : "not set") + " → " + (after.identificationType ? humanizeEnum(after.identificationType) : "not set"));
  }
  if (idNumberChanged) parts.push("ID number changed");
  return parts.join("; ");
}
