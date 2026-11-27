import { formatDate } from "@/lib/time/format";
import type { NextBilling } from "@/server/client-services/pick-next-billing";
import { dayDate } from "./day-date";
import { cadenceLabel } from "./cadence-label";
import { servicesHref } from "./services-href";
import type { ServicesSearch } from "./services-search";

// One service as the roster service returns it.
export type RosterServiceRow = {
  id: string;
  companyId: string;
  companyName: string;
  familyName: string;
  serviceName: string;
  status: string;
  cadence: string;
  customCadenceLabel: string | null;
  startDay: string;
  nextDeadlineDay: string | null;
  warnings: string[];
  billing: NextBilling | null;
};

// What the Services table shows for one service: plain text and ids, safe to hand to a client component.
export type ServiceTableRow = {
  id: string;
  companyHref: string;
  editHref: string;
  company: string;
  family: string;
  service: string;
  status: string;
  cadence: string;
  next: string;
  start: string;
  warnings: string[];
  billing: NextBilling | null;
};

export function toServiceTableRow(row: RosterServiceRow, search: ServicesSearch): ServiceTableRow {
  return {
    id: row.id,
    companyHref: "/companies/" + row.companyId,
    editHref: servicesHref(search, { service: row.id }),
    company: row.companyName,
    family: row.familyName,
    service: row.serviceName,
    status: row.status,
    cadence: row.cadence === "CUSTOM" && row.customCadenceLabel ? row.customCadenceLabel : cadenceLabel(row.cadence),
    next: row.nextDeadlineDay ? formatDate(dayDate(row.nextDeadlineDay)) : "—",
    start: formatDate(dayDate(row.startDay)),
    warnings: row.warnings,
    billing: row.billing,
  };
}
