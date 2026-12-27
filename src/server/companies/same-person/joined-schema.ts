import { z } from "zod";

export const PERSON_JOINED = "COMPANY_PERSON_JOINED";
export const PERSON_PARTED = "COMPANY_PERSON_PARTED";

/** For so long a join is listed and can be undone. */
export const UNDO_DAYS = 30;

// What the history keeps of two entries said to be one person, so that it can be undone: the contact they were linked to, whether it was made for them, the posts and holdings that had none before, and in the entry of its Undo when it was said.
export const joinedSchema = z.object({ joinId: z.string(), name: z.string(), contactId: z.string(), isContactMade: z.boolean(), officerIds: z.array(z.string()), shareholderIds: z.array(z.string()), joinedAt: z.string().optional() });
