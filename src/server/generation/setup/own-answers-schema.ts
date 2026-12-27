import { z } from "zod";
import { resolutionListSchema } from "@/lib/templates/resolutions/resolution-list-schema";
import { documentSectionsSchema } from "@/lib/templates/sections/document-sections-schema";
import { personKeySchema } from "@/lib/templates/sections/oak-node-schemas";
import { personAnswersSchema } from "../person-answers/person-answers-schema";
import { companyAnswersSchema } from "@/lib/templates/company-answers/company-answers-schema";

const values = z.record(z.string().trim().min(1).max(100), z.string().max(5000));

// The answers of one document, by company then template. On the Generate documents page every document has its own, so a change in one never reaches another. What is
// not named here comes from the batch: the defaults of the company's records, and what an agent or an automation gave for all its documents.
export const ownAnswersSchema = z.record(
  z.string().max(64),
  z.record(
    z.string().max(64),
    z.strictObject({
      masterValues: values.optional(),
      companyAnswers: companyAnswersSchema.valueType.optional(),
      // The resolutions of this document, once somebody changed its template's.
      resolutions: resolutionListSchema.optional(),
      // The order of its sections and those added to it, once they are not simply its template's.
      sections: documentSectionsSchema.optional(),
      // Which of the company's agreements it is made for, for a template that prints one.
      agreementId: z.string().min(1).max(64).optional(),
      people: z.record(z.string().max(120), z.array(z.string().max(80)).max(200)).optional(),
      // Where everybody of a list stands, also whoever is switched off, once somebody moved or switched one: it says nothing of who is listed.
      peopleOrder: z.record(z.string().max(120), z.array(personKeySchema).max(2_000)).optional(),
      // What was answered about each of those people.
      personAnswers: personAnswersSchema.optional(),
    }),
  ),
);

export type OwnAnswers = z.infer<typeof ownAnswersSchema>;
export type OwnDocumentAnswers = OwnAnswers[string][string];
