import { z } from "zod";
import type { StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";

const STORED = z.object({
  companyAnswers: z.record(z.string(), z.union([z.strictObject({ person: z.string() }), z.strictObject({ text: z.string(), details: z.record(z.string(), z.string()).optional() })])),
});

// The person and fee answers a batch item was made with (configuration.companyAnswers). Empty for an item with none, and for damaged data.
export function readItemAnswers(configuration: unknown): Record<string, StoredCompanyAnswer> {
  const parsed = STORED.safeParse(configuration);
  return parsed.success ? parsed.data.companyAnswers : {};
}
