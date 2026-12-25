import { z } from "zod";
import { resolutionListSchema } from "@/lib/templates/resolutions/resolution-list-schema";
import { companyAnswersSchema } from "@/lib/templates/company-answers/company-answers-schema";

const values = z.record(z.string().trim().min(1).max(100), z.string().max(5000));

// The answers that hold for one document only ("Only here"), by company then template: they stand in for the batch's shared values, that company's
// own answers and its lists of people. Everything not named here follows the batch.
export const ownAnswersSchema = z.record(
  z.string().max(64),
  z.record(
    z.string().max(64),
    z.strictObject({
      masterValues: values.optional(),
      companyAnswers: companyAnswersSchema.valueType.optional(),
      // The resolutions of this document, once somebody changed its template's.
      resolutions: resolutionListSchema.optional(),
      // Which of the company's agreements it is made for, for a template that prints one.
      agreementId: z.string().min(1).max(64).optional(),
      people: z.record(z.string().max(120), z.array(z.string().max(80)).max(200)).optional(),
    }),
  ),
);

export type OwnAnswers = z.infer<typeof ownAnswersSchema>;
export type OwnDocumentAnswers = OwnAnswers[string][string];
