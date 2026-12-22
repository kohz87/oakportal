// Field keys of a new contact proposed by an automation. The prefix is not "contact." on purpose: a contact. key asks for a linked contact,
// which a new contact does not have yet (the same reason newCompany. is not company.).
export const NEW_CONTACT_PREFIX = "newContact.";
export const NEW_CONTACT_FIELDS = ["fullName", "email", "idNumber"] as const;
