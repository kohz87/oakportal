import type { Contact } from "@/generated/prisma/client";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { toSentrowebCountry } from "@/lib/screening/countries/to-sentroweb-country";
import type { ScreeningSubject } from "./subject-types";

type SearchDetails = Pick<ScreeningSubject, "name" | "isEntity" | "country" | "dateOfBirth" | "gender">;

// What Sentroweb is asked for a contact. A detail that is missing, unclear or can't be right is left out, never guessed: the search then finds more, not less.
export function contactSearchDetails(contact: Pick<Contact, "contactType" | "fullName" | "corporateName" | "nationality" | "dateOfBirth" | "gender">): SearchDetails {
  if (contact.contactType === "CORPORATE") return { name: contact.corporateName?.trim() || contact.fullName, isEntity: true, country: null, dateOfBirth: null, gender: null };
  const born = contact.dateOfBirth?.toISOString().slice(0, 10) ?? "";
  return {
    name: contact.fullName,
    isEntity: false,
    country: toSentrowebCountry(contact.nationality),
    dateOfBirth: born >= "1900-01-01" && born <= singaporeDayKey(new Date()) ? born : null,
    gender: contact.gender === "MALE" || contact.gender === "FEMALE" ? contact.gender : null,
  };
}
