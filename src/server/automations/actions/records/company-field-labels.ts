// Plain words for the company fields an automation can suggest, as the intake list shows them.
export const COMPANY_FIELD_LABEL: Record<string, string> = {
  "company.name": "Company name",
  "company.displayAlias": "Short name",
  "company.entityType": "Entity type",
  "company.status": "Status",
  "company.riskRating": "Risk rating",
  "company.primarySsicCode": "Main industry code",
  "company.primarySsicDescription": "Main industry description",
  "company.secondarySsicCode": "Second industry code",
  "company.secondarySsicDescription": "Second industry description",
  "company.financialYearEndDay": "Financial year end day",
  "company.financialYearEndMonth": "Financial year end month",
  "company.incorporationDate": "Incorporation date",
  "company.registrationDate": "Registration date",
  "company.lastAgmDate": "Last AGM date",
  "company.lastArFiledDate": "Last annual return filed",
  "company.accountsDueDate": "Accounts due date",
  "company.isGstRegistered": "GST registered",
  "company.gstRegistrationNumber": "GST registration number",
  "company.gstRegistrationDate": "GST registration date",
  "company.isRegisteredCharity": "Registered charity",
  "company.charityUEN": "Charity UEN",
};

// The label for a company field key, or the key itself when it has none.
export function companyFieldLabel(fieldKey: string): string {
  return COMPANY_FIELD_LABEL[fieldKey] ?? fieldKey;
}
