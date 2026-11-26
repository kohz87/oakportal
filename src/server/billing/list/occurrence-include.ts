
import type { BillingOccurrence } from "@/generated/prisma/client";

// The occurrence columns the list reads. Related names come from lookups, because the scoped client does not
// load relations through include or select.
export type OccurrenceRow = BillingOccurrence;
