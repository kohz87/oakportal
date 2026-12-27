import { z } from "zod";
import { companySortSchema } from "./company-sort-keys";
import { wholeNumberSaying } from "./whole-number-saying";

export const COMPANY_STAGES = ["PROSPECT", "ONBOARDING", "ACTIVE", "DORMANT", "CEASED"] as const;
const ENTITY_TYPES = [
  "PRIVATE_LIMITED", "EXEMPTED_PRIVATE_LIMITED", "PUBLIC_LIMITED", "PUBLIC_COMPANY_LIMITED_BY_GUARANTEE",
  "SOLE_PROPRIETORSHIP", "PARTNERSHIP", "LIMITED_PARTNERSHIP", "LIMITED_LIABILITY_PARTNERSHIP",
  "FOREIGN_COMPANY", "VARIABLE_CAPITAL_COMPANY", "OTHER",
] as const;
const COMPANY_STATUSES = [
  "LIVE", "STRUCK_OFF", "WINDING_UP", "DISSOLVED", "IN_LIQUIDATION", "IN_RECEIVERSHIP", "AMALGAMATED", "CONVERTED", "OTHER",
] as const;
const RISK_RATINGS = ["LOW", "MEDIUM", "HIGH", "NOT_RATED"] as const;
const OFFICER_ROLES = [
  "DIRECTOR", "MANAGING_DIRECTOR", "ALTERNATE_DIRECTOR", "NOMINEE_DIRECTOR", "SECRETARY", "CEO", "CFO",
  "AUDITOR", "LIQUIDATOR", "RECEIVER", "JUDICIAL_MANAGER",
] as const;
const IDENTIFICATION_TYPES = ["NRIC", "FIN", "PASSPORT", "UEN", "OTHER"] as const;
const CONTACT_TYPES = ["INDIVIDUAL", "CORPORATE"] as const;
const ADDRESS_TYPES = ["REGISTERED_OFFICE", "MAILING", "RESIDENTIAL", "BUSINESS"] as const;

export const idSchema = z.string().trim().min(1).max(64);
const textSchema = z.string().trim().min(1).max(200);
const shortText = z.string().trim().max(200).nullable().optional();
// An SSIC activity code is exactly five digits.
// A blank code means none.
const ssicCode = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().regex(/^\d{5}$/, "Enter the 5-digit SSIC code, for example 62011.").nullable().optional(),
);
const longText = z.string().trim().max(2000).nullable().optional();
const noteText = z.string().max(20000).nullable().optional();
const currencyCode = z.string().trim().length(3).toUpperCase();
// A calendar day is stored as UTC midnight of that day, so the @db.Date column keeps the same day.
const dateInput = z.iso.date().transform((day) => new Date(day + "T00:00:00Z"));
const optionalDate = dateInput.nullable().optional();
// Money is integer cents and share counts are whole numbers; both arrive as numbers or digit strings.
const wholeNumber = wholeNumberSaying("Enter a whole number.");
const optionalWholeNumber = wholeNumber.nullable().optional();
const parValueText = z.string().regex(/^\d{1,14}(\.\d{1,4})?$/, "Enter a par value with up to 4 decimal places.").nullable().optional();
const PERCENT_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;
// The 100 limit only runs on text of that shape: a failed pattern does not stop the checks after it.
const percentText = z
  .string()
  .regex(PERCENT_PATTERN, "Enter a percentage from 0 to 100, with up to 2 decimal places.")
  .refine((text) => !PERCENT_PATTERN.test(text) || Number(text) <= 100, "Enter a percentage from 0 to 100.")
  .nullable()
  .optional();
const uenInput = z.string().trim().toUpperCase().regex(/^[0-9A-Z]{8,10}$/, "Enter a valid UEN: 8 to 10 letters and numbers with no spaces, for example 202512345A.");
const postalCode = z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit postal code.");
// "N/A" and "S****567D" are no ID numbers: they have no digit, or a sign that stands in the place of digits.
const isWholeNumber = (text: string) => /\p{Nd}/u.test(text) && !/[*•●∙·…×_?#]|X{3}/i.test(text.replace(/[\s-]+/g, ""));
const idNumberText = z.string().trim().min(1).max(40).refine(isWholeNumber, "This isn't a whole ID number. Type all of it, or leave it empty.").nullable().optional();

export const companyIdOnlySchema = z.object({ companyId: idSchema });

export const companyFilterSchema = z.object({
  search: z.string().trim().max(100).optional(),
  ownerUserId: idSchema.optional(),
  companyId: idSchema.optional(),
  includeDeleted: z.boolean().optional(),
});

export const listCompaniesSchema = companyFilterSchema.extend({
  stage: z.enum(COMPANY_STAGES).optional(),
  limit: z.number().int().min(1).max(500).optional(),
  page: z.number().int().min(1).max(100000).optional(),
  sort: companySortSchema.optional(),
});

export const getCompanySchema = companyIdOnlySchema;

const companyProfileFields = z.object({
  name: textSchema.optional(),
  displayAlias: z.string().trim().max(10).nullable().optional(),
  entityType: z.enum(ENTITY_TYPES).optional(),
  status: z.enum(COMPANY_STATUSES).optional(),
  riskRating: z.enum(RISK_RATINGS).optional(),
  primarySsicCode: ssicCode,
  primarySsicDescription: shortText,
  secondarySsicCode: ssicCode,
  secondarySsicDescription: shortText,
  financialYearEndDay: z.number().int().min(1).max(31).nullable().optional(),
  financialYearEndMonth: z.number().int().min(1).max(12).nullable().optional(),
  incorporationDate: optionalDate,
  registrationDate: optionalDate,
  lastAgmDate: optionalDate,
  lastArFiledDate: optionalDate,
  accountsDueDate: optionalDate,
  isGstRegistered: z.boolean().optional(),
  gstRegistrationNumber: shortText,
  gstRegistrationDate: optionalDate,
  isRegisteredCharity: z.boolean().optional(),
  charityUEN: shortText,
});

export const registeredAddressSchema = z.object({
  block: shortText,
  streetName: textSchema,
  level: shortText,
  unit: shortText,
  buildingName: shortText,
  postalCode,
  effectiveFrom: optionalDate,
});

// The paid-up capital line the company form edits: one ordinary-share line marked paid up.
export const paidUpCapitalSchema = z.object({
  shareCapitalId: idSchema.nullable().optional(),
  numberOfShares: wholeNumberSaying("Enter the issued shares. They go together with the paid-up capital."),
  totalValueCents: wholeNumberSaying(
    "Enter the paid-up capital. It goes together with the issued shares.",
    "Enter an amount in dollars, like 100000.00 (two decimals at most).",
  ),
  currency: currencyCode.default("SGD"),
});

// One share capital line's shares and amount: the id of the line, or none to add the first line of a company without any.
export const shareCapitalLineSchema = paidUpCapitalSchema.omit({ currency: true }).extend({ companyId: idSchema });

export const createCompanySchema = companyProfileFields
  .pick({
    name: true, displayAlias: true, entityType: true, status: true, riskRating: true,
    primarySsicCode: true, primarySsicDescription: true, incorporationDate: true, registrationDate: true,
    financialYearEndDay: true, financialYearEndMonth: true,
  })
  .extend({
    name: textSchema,
    uen: uenInput,
    ownerUserId: idSchema.nullable().optional(),
    registeredAddress: registeredAddressSchema.nullable().optional(),
    paidUpCapital: paidUpCapitalSchema.nullable().optional(),
  });

export const updateCompanySchema = companyProfileFields.extend({
  companyId: idSchema,
  ownerUserId: idSchema.nullable().optional(),
  registeredAddress: registeredAddressSchema.nullable().optional(),
  paidUpCapital: paidUpCapitalSchema.nullable().optional(),
  // Why the year end changes: the company changed it (past periods and deadlines stay) or the old one was wrong (nothing is kept).
  fyeChange: z.enum(["changed", "corrected"]).optional(),
  // Why the year end is being cleared. Needed whenever an update takes a year end that was set back to not set.
  fyeClearReason: z.string().trim().min(5, "Say why in at least 5 characters.").max(200, "Keep the reason to 200 characters or fewer.").optional(),
  // The year of the first financial year end; confirms the first period (incorporation date to that year's year end).
  firstFinancialYear: z
    .number({ error: "Enter the year as four digits, for example 2021." })
    .int("Enter the year as four digits, for example 2021.")
    .min(1900, "Enter the year as four digits, for example 2021.")
    .max(2200, "Enter the year as four digits, for example 2021.")
    .optional(),
});

// A new company name with the day it took effect; the old name is kept as a former name.
export const changeCompanyNameSchema = z.object({
  companyId: idSchema,
  newName: textSchema,
  effectiveDate: z.iso.date({ error: "Enter the date the new name took effect." }),
});

// A confirmed financial period: start and end days, optional years of assessment and a note.
export const financialPeriodSchema = z.object({
  companyId: idSchema,
  periodStart: z.iso.date({ error: "Enter the date this period starts." }),
  periodEnd: z.iso.date({ error: "Enter the date this period ends." }),
  yearsOfAssessment: z.array(z.number().int().min(1990).max(2200)).max(3).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});
// One year's directors' fees: the entry's id when an existing one is changed. The amount is a total in cents, small enough to print exactly.
export const directorFeesSchema = z.object({
  companyId: idSchema,
  feesId: idSchema.nullable().optional(),
  financialYearEnd: z.iso.date({ error: "Enter the date the financial year ends." }).refine((day) => day >= "1900-01-01" && day <= "2200-12-31", "Enter a year between 1900 and 2200."),
  amountCents: wholeNumberSaying("Enter the total fees for the year.", "Enter an amount, like 24000.00 (two decimals at most).").refine(
    (cents) => cents <= BigInt(Number.MAX_SAFE_INTEGER),
    "Enter a smaller amount.",
  ),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Choose a currency."),
});
export const removeDirectorFeesSchema = z.object({ companyId: idSchema, feesId: idSchema });
export const removeFinancialPeriodSchema = z.object({ companyId: idSchema, periodId: idSchema });
export const listFinancialPeriodsSchema = z.object({ companyId: idSchema });

// expectedStage: the stage the person saw. When the company is no longer in it, the change is refused instead of overwriting a newer one.
export const setCompanyStageSchema = z.object({ companyId: idSchema, stage: z.enum(COMPANY_STAGES), expectedStage: z.enum(COMPANY_STAGES).optional() });

export const assignCompanyOwnerSchema = z.object({ companyId: idSchema, ownerUserId: idSchema.nullable() });

const bulkCompanyIds = z.array(idSchema).min(1, "Pick at least one company.").max(200, "Pick at most 200 companies at a time.");

export const bulkAssignCompanyOwnerSchema = z.object({ companyIds: bulkCompanyIds, ownerUserId: idSchema.nullable() });

export const bulkSetCompanyStageSchema = z.object({ companyIds: bulkCompanyIds, stage: z.enum(COMPANY_STAGES) });

export const bulkArchiveCompaniesSchema = z.object({ companyIds: bulkCompanyIds });

export const softDeleteCompanySchema = z.object({
  companyId: idSchema,
  reason: z.string().trim().max(300).optional(),
});

export const officerFields = z.object({
  role: z.enum(OFFICER_ROLES),
  name: textSchema,
  contactId: idSchema.nullable().optional(),
  identificationType: z.enum(IDENTIFICATION_TYPES).nullable().optional(),
  idNumber: idNumberText,
  nationality: shortText,
  address: longText,
  appointmentDate: optionalDate,
});

export const addOfficerSchema = officerFields.extend({ companyId: idSchema });

export const updateOfficerSchema = officerFields.partial().extend({ companyId: idSchema, officerId: idSchema });

export const endOfficerSchema = z.object({
  companyId: idSchema,
  officerId: idSchema,
  cessationDate: dateInput,
});

export const removeOfficerEndSchema = endOfficerSchema.omit({ cessationDate: true });

export const shareholderFields = z.object({
  name: textSchema,
  shareholderType: z.enum(CONTACT_TYPES).optional(),
  isNominee: z.boolean().optional(),
  contactId: idSchema.nullable().optional(),
  identificationType: z.enum(IDENTIFICATION_TYPES).nullable().optional(),
  idNumber: idNumberText,
  nationality: shortText,
  placeOfOrigin: shortText,
  address: longText,
  shareClass: z.string().trim().min(1).max(40).optional(),
  numberOfShares: wholeNumber,
  percentageHeld: percentText,
  currency: currencyCode.optional(),
  allotmentDate: optionalDate,
  transferDate: optionalDate,
  isCurrent: z.boolean().optional(),
});

export const addShareholderSchema = shareholderFields.extend({ companyId: idSchema });

export const updateShareholderSchema = shareholderFields
  .partial()
  .extend({ companyId: idSchema, shareholderId: idSchema });

export const removeShareholderSchema = z.object({ companyId: idSchema, shareholderId: idSchema });

export const upsertShareCapitalSchema = z.object({
  companyId: idSchema,
  shareCapitalId: idSchema.nullable().optional(),
  shareClass: z.string().trim().min(1).max(40).default("ORDINARY"),
  currency: currencyCode.default("SGD"),
  numberOfShares: wholeNumber,
  parValue: parValueText,
  totalValueCents: wholeNumber,
  isPaidUp: z.boolean().optional(),
  isTreasury: z.boolean().optional(),
  effectiveDate: optionalDate,
});

export const setCompanyAddressSchema = registeredAddressSchema.extend({
  companyId: idSchema,
  addressType: z.enum(ADDRESS_TYPES),
});

export const addFormerNameSchema = z.object({
  companyId: idSchema,
  formerName: textSchema,
  effectiveFrom: dateInput,
  effectiveTo: optionalDate,
});

export const chargeFields = z.object({
  chargeHolderName: textSchema,
  chargeHolderId: idSchema.nullable().optional(),
  chargeNumber: shortText,
  chargeType: shortText,
  description: longText,
  amountSecuredCents: optionalWholeNumber,
  amountSecuredText: shortText,
  currency: currencyCode.nullable().optional(),
  registrationDate: optionalDate,
  dischargeDate: optionalDate,
  isFullyDischarged: z.boolean().optional(),
});

export const addChargeSchema = chargeFields.extend({ companyId: idSchema });

export const MAX_PARTY_ROWS = 20;

// A new company with its optional officers, shareholders and charges. Errors are keyed like "officers.0.name".
export const createCompanyWithPartiesSchema = createCompanySchema.extend({
  officers: z.array(officerFields).max(MAX_PARTY_ROWS).default([]),
  shareholders: z.array(shareholderFields).max(MAX_PARTY_ROWS).default([]),
  charges: z.array(chargeFields).max(MAX_PARTY_ROWS).default([]),
});

export const updateChargeSchema = chargeFields.partial().extend({ companyId: idSchema, chargeId: idSchema });

export const addCompanyNoteSchema = z.object({
  companyId: idSchema,
  title: z.string().trim().min(1).max(120).optional(),
  content: noteText,
});

export const updateCompanyNoteSchema = z.object({
  companyId: idSchema,
  noteId: idSchema,
  title: z.string().trim().min(1).max(120).optional(),
  content: noteText,
  order: z.number().int().min(0).max(999).optional(),
});
