// The contact columns a picked person's details are read from (the ID number only as its stored prefix and last four).
export const PERSON_CONTACT_SELECT = {
  id: true, contactType: true, fullName: true, identificationType: true, idNumberPrefix: true, idNumberLast4: true, nationality: true, fullAddress: true, corporateUen: true,
} as const;
