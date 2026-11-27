// ID types a contact type can carry (the same lists the edit form offers): companies use UEN or Other, people use NRIC, FIN or Passport.
const BY_CONTACT_TYPE: Record<string, readonly string[]> = {
  CORPORATE: ["UEN", "OTHER"],
  INDIVIDUAL: ["NRIC", "FIN", "PASSPORT"],
};

// True when a stored ID type still makes sense for the contact type, so a saved number can keep its label.
export function idTypeApplies(contactType: string, identificationType: string | null): boolean {
  return identificationType !== null && (BY_CONTACT_TYPE[contactType] ?? []).includes(identificationType);
}
