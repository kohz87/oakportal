import { dateText } from "./date-text";
import { formatOfficerRole } from "./format-officer-role";
import { maskedId } from "./masked-id";
import type { OfficerSnapshot } from "./build-template-data-types";

// One officer as a repeat-block item.
export function officerRow(officer: OfficerSnapshot): Record<string, string | null> {
  return {
    name: officer.name,
    role: formatOfficerRole(officer.role),
    idNumber: officer.idNumberFull ?? maskedId(officer.identificationPrefix, officer.identificationLast4),
    nationality: officer.nationality,
    address: officer.address,
    appointmentDate: dateText(officer.appointmentDate),
  };
}
