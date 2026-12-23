import { z } from "zod";
import { REMIND_EVERY_DAYS } from "@/server/esigning/reminder-day-choices";

const id = z.string().trim().min(1).max(64);

// One company's documents of a batch, handed to e-signing. send: false makes the envelope ready and leaves it a draft.
export const sendBatchSchema = z.object({
  batchId: id,
  companyId: id,
  // Who signs, as the page showed them, with the email checked there. Names, roles and places come from the documents that were made.
  signers: z.array(z.object({ key: z.string().min(1).max(200), email: z.string().trim().max(254) })).max(50),
  message: z.string().trim().max(2000),
  inTurn: z.boolean(),
  remindEvery: z.number().int().refine((days) => (REMIND_EVERY_DAYS as readonly number[]).includes(days), "Choose one of the days offered.").nullable(),
  send: z.boolean(),
});
