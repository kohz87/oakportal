import { SOURCE_CRM } from "../../source-map/source-crm";
import type { TableSpec } from "../../engine/types";
import { centsRule } from "../../rules/cents-rule";
import { idNumberRules } from "../../rules/id-number-rules";
import { uenRule } from "../../rules/uen-rule";

// Companies, contacts and their links. Child tables are read whole and kept only when their parent was copied, so a table
// comes after every table it links to (a note on a contact is skipped when the contact is not copied yet).
export const CRM_SPECS: TableSpec[] = [
  {
    target: "Company",
    source: "Company",
    map: SOURCE_CRM,
    scope: "tenant",
    rules: [
      uenRule("uen"),
      centsRule("paidUpCapitalAmount", "paidUpCapitalCents"),
      centsRule("issuedCapitalAmount", "issuedCapitalCents"),
      centsRule("annualReceiptsOrExpenditure", "annualReceiptsOrExpenditureCents"),
    ],
    drop: ["paidUpCapitalAmount", "issuedCapitalAmount", "annualReceiptsOrExpenditure", "sharePointFolderMapping"],
    unique: [["uen"]],
  },
  { target: "CompanyFormerName", source: "CompanyFormerName", map: SOURCE_CRM, scope: "all" },
  { target: "CompanyAddress", source: "CompanyAddress", map: SOURCE_CRM, scope: "all" },
  {
    target: "Contact",
    source: "Contact",
    map: SOURCE_CRM,
    scope: "tenant",
    rules: idNumberRules("identificationNumber"),
    drop: ["identificationNumber"],
    unique: [["identificationType", "idNumberHash"]],
    // R6: a second contact with the same ID number is kept, with its ID-number fields empty, and reported.
    onDuplicate: { blank: ["idNumberEncrypted", "idNumberPrefix", "idNumberLast4", "idNumberHash"] },
  },
  { target: "NoteTab", source: "NoteTab", map: SOURCE_CRM, scope: "all" },
  { target: "ContactDetail", source: "ContactDetail", map: SOURCE_CRM, scope: "all" },
  { target: "CompanyContact", source: "CompanyContact", map: SOURCE_CRM, scope: "all", unique: [["companyId", "contactId", "relationship"]] },
  {
    target: "CompanyOfficer",
    source: "CompanyOfficer",
    map: SOURCE_CRM,
    scope: "all",
    rules: idNumberRules("identificationNumber"),
    drop: ["identificationNumber"],
  },
  { target: "ShareCapital", source: "ShareCapital", map: SOURCE_CRM, scope: "all", rules: [centsRule("totalValue", "totalValueCents")], drop: ["totalValue"] },
  {
    target: "CompanyShareholder",
    source: "CompanyShareholder",
    map: SOURCE_CRM,
    scope: "all",
    rules: idNumberRules("identificationNumber"),
    drop: ["identificationNumber"],
  },
  { target: "CompanyAuditor", source: "CompanyAuditor", map: SOURCE_CRM, scope: "all" },
  { target: "CompanyCharge", source: "CompanyCharge", map: SOURCE_CRM, scope: "all", rules: [centsRule("amountSecured", "amountSecuredCents")], drop: ["amountSecured"] },
  { target: "UserCompanyAssignment", source: "UserCompanyAssignment", map: SOURCE_CRM, scope: "all" },
  { target: "ContactDuplicateDecision", source: "ContactDuplicateDecision", map: SOURCE_CRM, scope: "tenant" },
  { target: "ContactMergeOperation", source: "ContactMergeOperation", map: SOURCE_CRM, scope: "tenant" },
  { target: "AcraEntity", source: "AcraEntity", map: SOURCE_CRM, scope: "all" },
  { target: "AcraSyncState", source: "AcraSyncState", map: SOURCE_CRM, scope: "all" },
];
