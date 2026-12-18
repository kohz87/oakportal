// Field keys and audit actions of the onboarding proposals (new company, add service, send envelope).
// The prefixes are not "company." on purpose: any company. key makes the intake apply demand a linked company, which a new company cannot have.
export const NEW_COMPANY_PREFIX = "newCompany.";
export const NEW_COMPANY_FIELDS = [
  "name",
  "uen",
  "entityType",
  "status",
  "incorporationDate",
  "registrationDate",
  "primarySsicCode",
  "primarySsicDescription",
  "financialYearEnd",
  "registeredAddress",
  "paidUpCapital",
  "ownerUserId",
  "reason",
] as const;

export const SERVICE_ADD_KEY = "service.add";
export const SERVICE_START_KEY = "service.startDate";
export const SERVICE_YEAR_KEY = "service.engagementStartYearOfAssessment";
export const SERVICE_REASON_KEY = "service.reason";
// Done-marker audit action: the service exists, so a re-apply only has to finish generating its cycles.
export const SERVICE_ADDED_ACTION = "INTAKE_SERVICE_ADDED";

export const ENVELOPE_SEND_KEY = "envelope.send";
// Done-marker audit action: the envelope is already sent, so a re-apply must not send it twice.
export const ENVELOPE_SENT_ACTION = "INTAKE_ENVELOPE_SENT";
