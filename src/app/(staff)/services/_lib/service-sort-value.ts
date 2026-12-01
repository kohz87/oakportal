import { cadenceLabel } from "../../setup/catalog/_lib/cadence-label";
import { serviceStatusView } from "./service-status";
import type { RosterServiceRow } from "./to-service-table-row";

// What a service row sorts on under a column key: the words the table shows (status, cadence), days for the two date columns, and
// nothing for a service with no next deadline (those go last whichever way it sorts).
export function serviceSortValue(row: RosterServiceRow, key: string): unknown {
  if (key === "company") return row.companyName;
  if (key === "family") return row.familyName;
  if (key === "service") return row.serviceName;
  if (key === "status") return serviceStatusView(row.status).label;
  if (key === "cadence") return cadenceLabel(row.cadence, row.customCadenceLabel);
  if (key === "next") return row.nextDeadlineDay;
  if (key === "start") return row.startDay;
  return undefined;
}
