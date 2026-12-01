import { shortCompanyName } from "@/lib/labels/short-company-name";

// The Company cell of a response or draft: the linked company, else the name the respondent typed (marked as not on file
// yet), else a plain "Not linked yet". "New company" is a proposal in the intake inbox, not a company.
export function responseCompanyLabel(companyName: string | null, givenName: string | null = null): string {
  if (companyName) return shortCompanyName(companyName);
  if (givenName) return shortCompanyName(givenName) + " (not on file yet)";
  return "Not linked yet";
}
