import { companyDetailData } from "./company-detail-data";
import { dateText } from "./date-text";
import { financialYearEndText } from "./financial-year-end-text";
import { moneyTextOrNull } from "./money-text-or-null";
import { officerRow } from "./officer-row";
import { shareholderRow } from "./shareholder-row";
import type { TemplateDataInput } from "./build-template-data-types";
import { formatDate } from "@/lib/time/format";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

// The data a template is filled with, from plain snapshots. Keys match PLACEHOLDER_CATALOGUE and
// REPEAT_BLOCKS. Unknown values are null, so the renderer shows them as missing rather than blank.
export function buildSnapshotData(input: TemplateDataInput): Record<string, unknown> {
  const c = input.company;
  const contact = input.contact;
  return {
    company: {
      name: c.name,
      uen: c.uen,
      entityType: c.entityType ? humanizeEnum(c.entityType) : null,
      status: c.status ? humanizeEnum(c.status) : null,
      incorporationDate: dateText(c.incorporationDate),
      registeredAddress: c.registeredAddress,
      homeCurrency: c.homeCurrency,
      paidUpCapital: moneyTextOrNull(c.paidUpCapitalCents, c.homeCurrency),
      issuedCapital: moneyTextOrNull(c.issuedCapitalCents, c.homeCurrency),
      financialYearEnd: financialYearEndText(c.financialYearEndDay, c.financialYearEndMonth),
      lastAgmDate: dateText(c.lastAgmDate),
      ...companyDetailData(c.details, input.documentYearEnd),
    },
    contact: {
      name: contact?.name ?? null,
      email: contact?.email ?? null,
      phone: contact?.phone ?? null,
    },
    firm: { name: input.firmName, address: input.firmAddress ?? null, uen: input.firmUen ?? null },
    today: formatDate(input.today),
    // Tested by conditions brought over from Word ("Directors" or "Director"): "Yes", or no value.
    "directors.isPlural": c.officers.filter((officer) => officer.role.toUpperCase().includes("DIRECTOR")).length > 1 ? "Yes" : null,
    "shareholders.isPlural": c.shareholders.length > 1 ? "Yes" : null,
    officers: c.officers.map(officerRow),
    shareholders: c.shareholders.map(shareholderRow),
  };
}
