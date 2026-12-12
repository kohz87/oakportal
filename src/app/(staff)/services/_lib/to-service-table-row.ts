import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { formatDate } from "@/lib/time/format";
import type { BillingSchedule } from "@/server/client-services/billing-schedule";
import type { NextBilling } from "@/server/client-services/pick-next-billing";
import { cadenceLabel } from "../../setup/catalog/_lib/cadence-label";
import { dayDate } from "./day-date";
import { nextDeadlineLabel } from "./next-deadline-label";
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
  nextDeadlineRuleCode: string | null;
  nextDeadlineRuleName: string | null;
  /** False when the deadline is the company's own and not linked to this service yet. */
  nextDeadlineLinked?: boolean;
  warnings: string[];
  billing: NextBilling | null;
  billingSchedule: BillingSchedule;
};

// What the Services table shows for one service: plain text and ids, safe to hand to a client component.
export type ServiceTableRow = {
  id: string;
  companyHref: string;
  editHref: string;
  /** Where "Assign client owner" leads: the same list with the owner dialog for this service. */
  assignOwnerHref: string;
  company: string;
  family: string;
  service: string;
  status: string;
  cadence: string;
  next: string;
  /** Why the Next deadline is the company's and not the service's, when it is; otherwise null. */
  nextHint: string | null;
  start: string;
  warnings: string[];
  billing: NextBilling | null;
  billingSchedule: BillingSchedule;
  /** Set by the table for a person who may assign owners (assignOwnerHref). */
  ownerHref?: string;
};

// Shown beside a Next deadline that comes from the client and is not linked to the service.
export const UNLINKED_HINT = "Client deadline, not linked to this service yet";

export function toServiceTableRow(row: RosterServiceRow, search: ServicesSearch, todayKey: string = storedDayKey(sgToday())): ServiceTableRow {
  return {
    id: row.id,
    companyHref: "/companies/" + row.companyId,
    editHref: servicesHref(search, { service: row.id }),
    assignOwnerHref: servicesHref(search, { service: row.id, assign: "owner" }),
    company: shortCompanyName(row.companyName),
    family: row.familyName,
    service: row.serviceName,
    status: row.status,
    cadence: cadenceLabel(row.cadence, row.customCadenceLabel),
    next: nextDeadlineLabel(row, todayKey),
    nextHint: row.nextDeadlineDay && row.nextDeadlineLinked === false ? UNLINKED_HINT : null,
    start: formatDate(dayDate(row.startDay)),
    warnings: row.warnings,
    billing: row.billing,
    billingSchedule: row.billingSchedule,
  };
}
