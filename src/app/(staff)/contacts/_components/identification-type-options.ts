import type { SelectOption } from "@/components/ui";

// ID types offered for a contact type. Companies use UEN or Other; people use NRIC, FIN or Passport.
export function identificationTypeOptions(contactType: string): SelectOption[] {
  if (contactType === "CORPORATE") {
    return [
      { value: "UEN", label: "UEN" },
      { value: "OTHER", label: "Other" },
    ];
  }
  return [
    { value: "NRIC", label: "NRIC" },
    { value: "FIN", label: "FIN" },
    { value: "PASSPORT", label: "Passport" },
  ];
}
