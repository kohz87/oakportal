import type { CompanySnapshot } from "@/lib/templates/build-template-data-types";
import { maskedId } from "@/lib/templates/masked-id";
import { dateText } from "@/lib/templates/date-text";
import { officerRow } from "@/lib/templates/officer-row";
import { shareholderRow } from "@/lib/templates/shareholder-row";
import { idLabel } from "./id-label";
import type { OakDocItem } from "./oak-doc-types";
import { singaporeIsoDate } from "./singapore-iso-date";

// The people a Word template's repeating sections list: each current director and each current shareholder, with the fields
// Oakportal holds for them. Details a person does not have are left out, so their controls stay visible.
// ID numbers are masked here; a generation run swaps in the full number by idKey. A company shows its UEN.
export function buildOakDocItems(company: CompanySnapshot): Record<string, OakDocItem[]> {
  const directors = company.officers
    .filter((officer) => officer.role.toUpperCase().includes("DIRECTOR"))
    .map((officer): OakDocItem => {
      const row = officerRow(officer);
      const record = officer.id ? "officer:" + officer.id : undefined;
      return {
        person: row.name ?? "",
        ...(record ? { recordKey: record, idKey: record } : {}),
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
    const record = holder.id ? "shareholder:" + holder.id : undefined;
    const uen = holder.isCorporate ? (holder.uen ?? "") : "";
    const idNumber = uen || (maskedId(holder.identificationPrefix ?? null, holder.identificationLast4 ?? null) ?? "");
    return {
      person: row.name ?? "",
      ...(record ? { recordKey: record } : {}),
      ...(record && !uen ? { idKey: record } : {}),
      values: {
        ...(holder.address ? { "shareholder.address": holder.address } : {}),
        ...(idNumber ? { "shareholder.identificationNumber": idNumber, "shareholder.idLabel": idLabel(uen ? "UEN" : (holder.identificationType ?? null), holder.isCorporate === true) } : {}),
        "shareholder.isCorporate": holder.isCorporate ? "Yes" : "",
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
