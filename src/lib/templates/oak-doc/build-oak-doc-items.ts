import type { CompanySnapshot } from "@/lib/templates/build-template-data-types";
import { dateText } from "@/lib/templates/date-text";
import { officerRow } from "@/lib/templates/officer-row";
import { shareholderRow } from "@/lib/templates/shareholder-row";
import type { OakDocItem } from "./oak-doc-types";
import { singaporeIsoDate } from "./singapore-iso-date";

// The people a Word template's repeating sections list: each current director and each current shareholder, with the fields
// Oakportal holds for them. Fields it does not hold (a shareholder's address, say) are left out, so their controls stay visible.
// ID numbers stay masked, as everywhere else in Oakportal.
export function buildOakDocItems(company: CompanySnapshot): Record<string, OakDocItem[]> {
  const directors = company.officers
    .filter((officer) => officer.role.toUpperCase().includes("DIRECTOR"))
    .map((officer): OakDocItem => {
      const row = officerRow(officer);
      return {
        person: row.name ?? "",
        values: {
          "director.name": row.name ?? "",
          "director.role": row.role ?? "",
          "director.identificationNumber": row.idNumber ?? "",
          "director.idLabel": "ID no.",
          "director.nationality": row.nationality ?? "",
          "director.appointmentDate": dateText(officer.appointmentDate) ?? "",
          "director.address": row.address ?? "",
        },
        dates: officer.appointmentDate ? { "director.appointmentDate": singaporeIsoDate(officer.appointmentDate) ?? "" } : {},
      };
    });
  const shareholders = company.shareholders.map((holder): OakDocItem => {
    const row = shareholderRow(holder);
    return {
      person: row.name ?? "",
      values: {
        "shareholder.name": row.name ?? "",
        "shareholder.shareClass": row.shareClass ?? "",
        "shareholder.numberOfShares": row.shares ?? "",
        "shareholder.percentageHeld": row.percentage ?? "",
      },
      dates: {},
    };
  });
  return { "repeat.directors": directors, "repeat.shareholders": shareholders };
}
