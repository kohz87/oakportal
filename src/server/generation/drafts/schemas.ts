import { z } from "zod";
import { personAnswersSchema } from "../person-answers/person-answers-schema";

// What the Generate wizard keeps: the chosen templates and companies, the shared values and where the person was.
export const wizardStateSchema = z.object({
  step: z.number().int().min(1).max(4),
  templateIds: z.array(z.string().min(1).max(60)).max(200),
  companyIds: z.array(z.string().min(1).max(60)).max(500),
  category: z.string().max(100),
  query: z.string().max(200),
  masterValues: z.record(z.string().max(200), z.string().max(5000)),
  // Answers to the Word templates' per-person questions, by company.
  personAnswers: z.record(z.string().max(64), personAnswersSchema).default({}),
});

export const saveWizardDraftSchema = z.object({
  // Present when the person is saving over a draft they already have.
  id: z.string().min(1).max(60).optional(),
  // A draft with no template in it is empty: there is nothing to come back to.
  state: wizardStateSchema.refine((state) => state.templateIds.length > 0, { message: "Add at least one template before saving a draft." }),
});

export type WizardDraftState = z.output<typeof wizardStateSchema>;
