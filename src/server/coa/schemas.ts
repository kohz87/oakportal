import { z } from "zod";
import { ACCOUNT_TYPE_ORDER } from "./account-type-order";

const code = z
  .string()
  .trim()
  .min(1, { error: "Enter the account code.", abort: true })
  .max(20, "Keep the code to 20 characters or fewer.")
  .regex(/^[0-9A-Za-z][0-9A-Za-z.-]*$/, "Use letters, digits, dots or hyphens, starting with a letter or digit.");
const name = z.string().trim().min(1, "Enter a name.").max(200, "Keep the name to 200 characters or fewer.");
const description = z.string().trim().max(500).nullable().optional();
const accountType = z.enum(ACCOUNT_TYPE_ORDER);
const id = z.string().min(1);
const sortOrder = z.number().int().min(0).max(100000);
const providerEnum = z.enum(["XERO", "QUICKBOOKS", "MYOB", "SAGE"]);
const externalText = z.string().trim().max(200).nullable().optional();
const REQUIRED_CODE = "Enter the code your accounting system uses for this account.";
const externalCode = z.string({ error: REQUIRED_CODE }).trim().min(1, REQUIRED_CODE).max(200);

export const createAccountSchema = z.object({
  code,
  name,
  description,
  accountType,
  parentId: id.nullable().optional(),
  companyId: id.nullable().optional(),
  sortOrder: sortOrder.optional(),
  isHeader: z.boolean().optional(),
  isTaxApplicable: z.boolean().optional(),
});

export const updateAccountSchema = z.object({
  accountId: id,
  code: code.optional(),
  name: name.optional(),
  description,
  accountType: accountType.optional(),
  parentId: id.nullable().optional(),
  sortOrder: sortOrder.optional(),
  isHeader: z.boolean().optional(),
  isTaxApplicable: z.boolean().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const deleteAccountSchema = z.object({ accountId: id });

export const createMappingSchema = z.object({
  accountId: id,
  companyId: id,
  provider: providerEnum,
  externalCode,
  externalName: externalText,
});

export const updateMappingSchema = z.object({
  mappingId: id,
  externalCode: externalCode.optional(),
  externalName: externalText,
});

export const deleteMappingSchema = z.object({ mappingId: id });
