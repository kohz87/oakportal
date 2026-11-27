import { z } from "zod";
import { MAX_CONTEXT_CHARS, MAX_LINES } from "./financial-constants";
import { parseMoneyToCents } from "./parse-money-to-cents";
import { parseQuantity } from "./parse-quantity";

// Inputs of the financial services. Blank optional text is read as "no value"; money is text such as "1,234.50".
const id = z.string().trim().min(1).max(64);
const money = z
  .string()
  .trim()
  .max(30)
  .refine((text) => parseMoneyToCents(text) !== null, "Enter an amount such as 1,234.50");
const optionalMoney = z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? null : value), money.nullable());
const quantity = z
  .string()
  .trim()
  .max(20)
  .refine((text) => parseQuantity(text) !== null, "Quantity can have at most four decimal places");
const dayText = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date as YYYY-MM-DD")
  .refine((day) => new Date(day + "T00:00:00Z").toISOString().slice(0, 10) === day, "This date does not exist");
const optionalDay = z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? null : value), dayText.nullable());
const optionalText = (max: number) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? null : value), z.string().trim().max(max).nullable());

export const financialDocumentSchema = z.object({ documentId: id });

export const extractFinancialSchema = z.object({
  documentId: id,
  model: optionalText(200).optional(),
  additionalContext: optionalText(MAX_CONTEXT_CHARS).optional(),
});

export const financialLineSchema = z.object({
  id: id.optional(),
  description: z.string().trim().min(1, "Describe the line").max(300),
  quantity,
  unitPrice: money,
  amount: money,
});

const versionStamp = z.string().trim().datetime();

export const updateFinancialSchema = z.object({
  documentId: id,
  // The updatedAt of the reading the person was looking at; null when there was none. Agents leave it out (the proposal pins it).
  expectedUpdatedAt: versionStamp.nullable().optional(),
  kind: z.enum(["INVOICE", "RECEIPT", "BILL"]).optional(),
  vendorName: optionalText(200).optional(),
  documentNumber: optionalText(100).optional(),
  documentDate: optionalDay.optional(),
  dueDate: optionalDay.optional(),
  currency: z
    .preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z
        .string()
        .trim()
        .regex(/^[A-Za-z]{3}$/, "Use a three-letter currency code such as SGD")
        .transform((code) => code.toUpperCase())
        .nullable(),
    )
    .optional(),
  subtotal: optionalMoney.optional(),
  tax: optionalMoney.optional(),
  total: optionalMoney.optional(),
  lines: z.array(financialLineSchema).max(MAX_LINES).optional(),
});

export type UpdateFinancialPatch = z.output<typeof updateFinancialSchema>;

export const approveFinancialSchema = z.object({
  documentId: id,
  expectedUpdatedAt: versionStamp.optional(),
  acknowledgeFlags: z.boolean().default(false),
});
