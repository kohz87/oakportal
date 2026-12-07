import type { EnvelopeView } from "@/server/esigning/get-envelope";

export type { EnvelopeView };
export type EnvelopeRecipientView = EnvelopeView["recipients"][number];
