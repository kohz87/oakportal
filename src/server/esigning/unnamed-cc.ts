import { nameFromEmail } from "@/lib/labels/name-from-email";

// Whether a CC person has no real name: the stored name is blank, or it is only the part of the email before "@".
export function isUnnamedCc(person: { type: string; name: string; email: string | null }): boolean {
  if (person.type !== "CC" || !person.email?.trim()) return false;
  const name = person.name.trim();
  return name === "" || name.toLowerCase() === nameFromEmail(person.email.trim()).toLowerCase();
}
