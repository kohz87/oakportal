import { z } from "zod";

// The columns of the contacts list that sort it (table column keys, so also the ?sort= values). Email, phone and companies come from other
// tables and do not sort.
export const CONTACT_SORT_KEYS = ["fullName", "contactType", "nationality"] as const;

export const contactSortSchema = z.object({ key: z.enum(CONTACT_SORT_KEYS), dir: z.enum(["asc", "desc"]) });
