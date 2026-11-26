import { z } from "zod";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";

// Input rules for document requests. Dates arrive as yyyy-mm-dd and are stored as UTC midnight of that day.
const idText = z.string().trim().min(1).max(64);
const dueDateInput = z
  .iso.date()
  .transform((day) => dayKeyToDbDate(day))
  .nullish();
const messageInput = z
  .string()
  .trim()
  .max(2000)
  .nullish()
  .transform((text) => (text ? text : null));
const itemTitle = z.string().trim().min(1, "Add a name for each document.").max(200);

export const requestIdSchema = idText;
export const itemIdSchema = idText;
export const uploaderNameSchema = z.string().trim().min(1, "Enter your name.").max(100);

export const createDocumentRequestSchema = z.object({
  companyId: idText,
  message: messageInput,
  dueDate: dueDateInput,
  reminderIntervalDays: z.union([z.literal(0), z.literal(3), z.literal(7)]),
  recipientContactIds: z.array(idText).min(1, "Pick at least one person.").max(20),
  items: z.array(itemTitle).min(1, "Pick at least one document.").max(30),
});
