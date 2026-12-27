import { shortCompanyName } from "./short-company-name";

// "Appointment of Corp Sec - Kopi Lane Holdings - 27 Nov 2026" where the company is said already: "Appointment of Corp Sec". Only the ending buildDocumentTitle gave goes; a title somebody
// wrote, or one with another company in it, stays as it is.
export function titleWithoutCompany(title: string, companyName: string): string {
  const own = title.replace(/ - \d{1,2} \p{L}+ \d{4}$/u, "");
  const company = " - " + shortCompanyName(companyName);
  const name = own !== title && own.endsWith(company) ? own.slice(0, -company.length).trim() : "";
  return name || title;
}
