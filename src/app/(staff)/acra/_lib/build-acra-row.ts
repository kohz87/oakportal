import { acraDateText } from "./acra-date-text";
import type { AcraRow } from "./acra-row";
import { describeAcraDataAsOf } from "./describe-acra-data-as-of";
import { describeAcraFye } from "./describe-acra-fye";

export interface AcraRecord {
  uen: string;
  entityName: string;
  entityType: string;
  entityStatus: string;
  companyTypeDescription: string | null;
  registrationIncorporateDate: string | null;
  accountDueDate: string | null;
  annualReturnDate: string | null;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  secondarySsicCode: string | null;
  secondarySsicDescription: string | null;
  address: string | null;
  postalCode: string | null;
  block: string | null;
  streetName: string | null;
  levelNo: string | null;
  unitNo: string | null;
  buildingName: string | null;
  noOfOfficers: string | null;
  formerEntityName1: string | null;
  uenOfAuditFirm1: string | null;
  dataAsOf: string;
}

// A stored ACRA record as a row of text for the records page and the CSV (type capitalised, dates as "27 Nov 2013", SSIC code with its description).
export function buildAcraRow(record: AcraRecord, href: string): AcraRow {
  // ACRA writes "na" for "nothing here" in any column: it reads as blank, as the date columns do.
  const text = (value: string | null) => (value?.trim().toLowerCase() === "na" ? "" : (value ?? ""));
  const joined = (...parts: (string | null)[]) => parts.map(text).filter(Boolean).join(" ");
  return {
    uen: record.uen,
    entityName: record.entityName,
    entityType: record.entityType.charAt(0).toUpperCase() + record.entityType.slice(1).toLowerCase(),
    companyTypeDescription: text(record.companyTypeDescription),
    entityStatus: record.entityStatus,
    registrationIncorporateDate: acraDateText(record.registrationIncorporateDate),
    accountDueDate: acraDateText(record.accountDueDate),
    annualReturnDate: acraDateText(record.annualReturnDate),
    fye: describeAcraFye(record),
    primarySsicCode: joined(record.primarySsicCode, record.primarySsicDescription),
    secondarySsicCode: joined(record.secondarySsicCode, record.secondarySsicDescription),
    address: text(record.address),
    postalCode: text(record.postalCode),
    block: text(record.block),
    streetName: text(record.streetName),
    levelNo: text(record.levelNo),
    unitNo: text(record.unitNo),
    buildingName: text(record.buildingName),
    noOfOfficers: text(record.noOfOfficers),
    formerEntityName1: text(record.formerEntityName1),
    uenOfAuditFirm1: text(record.uenOfAuditFirm1),
    dataAsOf: describeAcraDataAsOf(record.dataAsOf) || record.dataAsOf,
    href,
  };
}
