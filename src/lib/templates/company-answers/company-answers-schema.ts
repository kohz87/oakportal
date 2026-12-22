import { z } from "zod";
import { PERSON_ORIGINS } from "./company-answer-types";

const typed = z.string().trim().max(500, "Values are at most 500 characters.");

// The answers to the person and fee questions, by company then question (see CompanyAnswer).
export const companyAnswersSchema = z.record(
  z.string().max(64),
  z.record(
    z.string().min(1).max(200),
    z.union([
      z.strictObject({ person: z.string().max(80).regex(/^(officer|shareholder|contact):[A-Za-z0-9_-]+$/, "Choose the person again."), origin: z.enum(PERSON_ORIGINS).optional() }),
      z.strictObject({ fee: z.string().min(1).max(64) }),
      z.strictObject({ text: typed, details: z.record(z.string().max(200), typed).optional() }),
      z.strictObject({ none: z.literal(true) }),
    ]),
  ),
);
