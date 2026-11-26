import { z } from "zod";
import { MAX_LINES } from "./financial-constants";
import { parseMoneyToCents } from "./parse-money-to-cents";
import { parseQuantity } from "./parse-quantity";

// What the model must return. Amounts are printed decimal strings, turned into cents after this check. A scalar that
// does not check out is dropped (null) rather than failing the whole reading; a line with no description fails the reply.
const amountText = z
  .union([z.string(), z.number().finite()])
  .transform((value) => String(value).trim())
  .refine((text) => parseMoneyToCents(text) !== null, "Amount is not a valid money value");

const quantityText = z
  .union([z.string(), z.number().finite()])
  .transform((value) => String(value).trim())
  .refine((text) => parseQuantity(text) !== null, "Quantity is not valid");

const isoDay = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((day) => new Date(day + "T00:00:00Z").toISOString().slice(0, 10) === day, "Date is not valid");

const currencyCode = z
  .string()
  .trim()
  .regex(/^[A-Z]{3}$/);

export const aiFinancialReplySchema = z.object({
  kind: z.enum(["INVOICE", "RECEIPT", "BILL", "OTHER"]).nullish().catch(null),
  vendorName: z.string().trim().max(200).nullish().catch(null),
  documentNumber: z.string().trim().max(100).nullish().catch(null),
  documentDate: isoDay.nullish().catch(null),
  dueDate: isoDay.nullish().catch(null),
  currency: currencyCode.nullish().catch(null),
  subtotal: amountText.nullish().catch(null),
  tax: amountText.nullish().catch(null),
  total: amountText.nullish().catch(null),
  lines: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(300),
        quantity: quantityText.nullish().catch(null),
        unitPrice: amountText.nullish().catch(null),
        amount: amountText.nullish().catch(null),
      }),
    )
    .max(MAX_LINES)
    .default([]),
});

export type AiFinancialReading = z.output<typeof aiFinancialReplySchema>;
