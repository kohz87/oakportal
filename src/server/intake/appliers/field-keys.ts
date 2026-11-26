// Field keys of intake proposals. A key is "<area>.<field>"; the area picks the applier.
export const COMPANY_KEY_PREFIX = "company.";
export const CONTACT_KEY_PREFIX = "contact.";
// The document list of an agent's document-request proposal.
export const DOCUMENT_REQUEST_ITEMS_KEY = "vault.request.items";
// The people the request will be mailed to: [{ contactId }] only. Names and emails are looked up when the item is shown.
export const DOCUMENT_REQUEST_RECIPIENTS_KEY = "vault.request.recipients";
// The message and the due date of the request are fields of their own, so the approver sees and decides each one.
export const DOCUMENT_REQUEST_MESSAGE_KEY = "vault.request.message";
export const DOCUMENT_REQUEST_DUE_DATE_KEY = "vault.request.dueDate";
// Set in changes.fieldsVersion on proposals made with the message and due date as fields. Earlier ones are refused.
export const DOCUMENT_REQUEST_FIELDS_VERSION = 2;
export const COMPANY_ADDRESS_KEY = "company.registeredAddress";

// Company fields the company service accepts (updateCompanySchema). Anything else, such as the UEN, is not claimed.
export const COMPANY_PROFILE_KEYS: readonly string[] = [
  "name", "displayAlias", "entityType", "status", "riskRating", "primarySsicCode", "primarySsicDescription",
  "secondarySsicCode", "secondarySsicDescription", "financialYearEndDay", "financialYearEndMonth",
  "incorporationDate", "registrationDate", "lastAgmDate", "lastArFiledDate", "accountsDueDate",
  "isGstRegistered", "gstRegistrationNumber", "gstRegistrationDate", "isRegisteredCharity", "charityUEN",
];

// Contact fields the contact service accepts (updateContact), including the ID type. The ID number has its own applier.
export const CONTACT_FIELD_KEYS: readonly string[] = [
  "contactType", "firstName", "lastName", "fullName", "alias", "nationality", "dateOfBirth", "gender",
  "corporateName", "corporateUen", "fullAddress", "identificationType",
];

// The part of a key after its area prefix ("company.name" gives "name").
export function keyWithin(fieldKey: string, prefix: string): string {
  return fieldKey.slice(prefix.length);
}
