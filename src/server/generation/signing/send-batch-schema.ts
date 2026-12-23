import { z } from "zod";
import { documentSealSchema } from "@/lib/seal/document-seal-schema";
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
  // What the page showed of the documents, by their ids, and of who signs. Nothing else is sent.
  seal: z.object({ documents: z.record(id, documentSealSchema), signers: documentSealSchema }).default({ documents: {}, signers: {} }),
  // The documents of a Word file the person said nobody has to sign.
  onlyToRead: z.array(id).max(100).default([]),
});
