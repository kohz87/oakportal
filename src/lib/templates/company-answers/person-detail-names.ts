// The details a picked person supplies beside the name, as a key ends in them ("nominee.address").
export const PERSON_DETAIL_NAMES = ["name", "role", "email", "phone", "address", "nationality", "idNumber", "identificationNumber", "idLabel", "appointmentDate"] as const;
// The ones that print the person's ID number.
export const PERSON_ID_NAMES = ["idNumber", "identificationNumber"] as const;
