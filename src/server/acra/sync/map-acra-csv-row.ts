import { deriveAcraAddress } from "./derive-acra-address";
import { isAllowedEntityType } from "./is-allowed-entity-type";
import { isDeadEntityStatus } from "./is-dead-entity-status";
import { normalizeCsvDate } from "./normalize-csv-date";
import { trimAcraValue } from "./trim-acra-value";

const MAX_UEN_LENGTH = 32;
const MAX_NAME_LENGTH = 500;
const MAX_STATUS_LENGTH = 200;
const MAX_TYPE_LENGTH = 100;
const MAX_CONSTITUTION_LENGTH = 500;
const MAX_DATE_LENGTH = 50;
const MAX_ADDRESS_PART_LENGTH = 500;
const MAX_CODE_LENGTH = 50;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_COUNT_LENGTH = 20;
const MAX_ADDRESS_LENGTH = 1000;

// The columns the sync reads. A download without one of them is a changed file, not a list of rows to filter out.
const REQUIRED_COLUMNS = [
  "uen",
  "entity_name",
  "entity_status_description",
  "entity_type_description",
  "registration_incorporation_date",
  "account_due_date",
  "annual_return_date",
] as const;

export interface MappedAcraRow {
  uen: string;
  entityName: string;
  entityStatus: string;
  entityType: string;
  companyTypeDescription: string;
  registrationIncorporateDate: string;
  block: string;
  streetName: string;
  levelNo: string;
  unitNo: string;
  buildingName: string;
  postalCode: string;
  address: string;
  accountDueDate: string;
  annualReturnDate: string;
  primarySsicCode: string;
  primarySsicDescription: string;
  secondarySsicCode: string;
  secondarySsicDescription: string;
  noOfOfficers: string;
  formerEntityName1: string;
  uenOfAuditFirm1: string;
}

// Maps one CSV row (keyed by header) to a stored row, or null when it is not kept. keepUens holds the UENs (upper case) of the
// companies in this workspace: their row is kept whatever its type or status, so a struck-off client still shows its ACRA status.
// The header check runs first (every required column), so a changed ACRA header fails the import instead of filtering every row out silently.
export function mapAcraCsvRow(row: Record<string, string>, keepUens: ReadonlySet<string>): MappedAcraRow | null {
  if (!row || typeof row !== "object") return null;
  for (const column of REQUIRED_COLUMNS) {
    if (!Object.hasOwn(row, column)) throw new Error("ACRA CSV is missing required " + column + " column");
  }

  const uen = trimAcraValue(row.uen, MAX_UEN_LENGTH);
  const entityName = trimAcraValue(row.entity_name, MAX_NAME_LENGTH);
  const entityStatus = trimAcraValue(row.entity_status_description, MAX_STATUS_LENGTH);
  const entityType = trimAcraValue(row.entity_type_description, MAX_TYPE_LENGTH);
  if (!uen || !entityName) return null;

  const keep = keepUens.has(uen.toUpperCase());
  if (!keep && (!isAllowedEntityType(entityType) || isDeadEntityStatus(entityStatus))) return null;

  const block = trimAcraValue(row.block, MAX_CODE_LENGTH);
  const streetName = trimAcraValue(row.street_name, MAX_ADDRESS_PART_LENGTH);
  const levelNo = trimAcraValue(row.level_no, MAX_CODE_LENGTH);
  const unitNo = trimAcraValue(row.unit_no, MAX_CODE_LENGTH);
  const buildingName = trimAcraValue(row.building_name, MAX_ADDRESS_PART_LENGTH);
  const postalCode = trimAcraValue(row.postal_code, MAX_CODE_LENGTH);

  return {
    uen,
    entityName,
    entityStatus,
    entityType,
    companyTypeDescription: trimAcraValue(row.company_type_description, MAX_CONSTITUTION_LENGTH),
    registrationIncorporateDate: normalizeCsvDate(trimAcraValue(row.registration_incorporation_date, MAX_DATE_LENGTH)),
    block,
    streetName,
    levelNo,
    unitNo,
    buildingName,
    postalCode,
    address: trimAcraValue(deriveAcraAddress({ block, streetName, buildingName, levelNo, unitNo, postalCode }), MAX_ADDRESS_LENGTH),
    accountDueDate: normalizeCsvDate(trimAcraValue(row.account_due_date, MAX_DATE_LENGTH)),
    annualReturnDate: normalizeCsvDate(trimAcraValue(row.annual_return_date, MAX_DATE_LENGTH)),
    primarySsicCode: trimAcraValue(row.primary_ssic_code, MAX_CODE_LENGTH),
    primarySsicDescription: trimAcraValue(row.primary_ssic_description, MAX_DESCRIPTION_LENGTH),
    secondarySsicCode: trimAcraValue(row.secondary_ssic_code, MAX_CODE_LENGTH),
    secondarySsicDescription: trimAcraValue(row.secondary_ssic_description, MAX_DESCRIPTION_LENGTH),
    noOfOfficers: trimAcraValue(row.no_of_officers, MAX_COUNT_LENGTH),
    formerEntityName1: trimAcraValue(row.former_entity_name1, MAX_NAME_LENGTH),
    uenOfAuditFirm1: trimAcraValue(row.uen_of_audit_firm1, MAX_UEN_LENGTH),
  };
}
