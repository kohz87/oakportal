import { z } from "zod";

// The columns of the companies list that sort it (the keys are the table's column keys, so they are also the ?sort= values).
export const COMPANY_SORT_KEYS = [
  "name",
  "stage",
  "riskRating",
  "financialYearEnd",
  "ownerName",
  "status",
  "address",
  "entityType",
  "currency",
  "incorporated",
  "officerCount",
  "shareholderCount",
  "paidUpCapital",
  "issuedCapital",
] as const;

export const companySortSchema = z.object({ key: z.enum(COMPANY_SORT_KEYS), dir: z.enum(["asc", "desc"]) });
