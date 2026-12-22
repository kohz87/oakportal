import { z } from "zod";
import { PERSON_ORIGINS, type StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";

const STORED = z.object({
  companyAnswers: z.record(z.string(), z.union([z.strictObject({ person: z.string(), origin: z.enum(PERSON_ORIGINS).optional() }), z.strictObject({ text: z.string(), details: z.record(z.string(), z.string()).optional() })])),
});

// The person and fee answers a batch item was made with (configuration.companyAnswers). Empty for an item with none, and for damaged data.
// An item from before 23 December 2026 does not say where a person was found (origin).
export function readItemAnswers(configuration: unknown): Record<string, StoredCompanyAnswer> {
  const parsed = STORED.safeParse(configuration);
  return parsed.success ? parsed.data.companyAnswers : {};
}
