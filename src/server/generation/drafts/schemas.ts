import { z } from "zod";
import { companyAnswersSchema } from "@/lib/templates/company-answers/company-answers-schema";
import { batchSectionTicksSchema, NO_SECTION_TICKS } from "@/lib/templates/sections/batch-section-ticks-schema";
import { ownAnswersSchema } from "../setup/own-answers-schema";
import { keptWordingSchema } from "./kept-wording-schema";
import { personAnswersSchema } from "../person-answers/person-answers-schema";

// What the Generate wizard keeps: the chosen templates and companies, the shared values and where the person was.
export const wizardStateSchema = z.object({
  // Of three steps (steps: 3), or of the two or four there were before (draftStep).
  step: z.number().int().min(1).max(4),
  steps: z.union([z.literal(2), z.literal(3)]).optional(),
  templateIds: z.array(z.string().min(1).max(60)).max(200),
  companyIds: z.array(z.string().min(1).max(60)).max(500),
  category: z.string().max(100),
  query: z.string().max(200),
  masterValues: z.record(z.string().max(200), z.string().max(5000)),
  // Answers to the Word templates' per-person questions, by company.
  personAnswers: z.record(z.string().max(64), personAnswersSchema).default({}),
  // Each company's own person and fee answers (keys and typed text; a picked fee is kept by its id, never its amount).
  companyAnswers: companyAnswersSchema.default({}),
  // The sections ticked or unticked by hand; a draft from before sections has none.
  sectionTicks: batchSectionTicksSchema.default(NO_SECTION_TICKS),
  // The people picked, and the names of the ones found by searching the contacts (so they can be shown again).
  people: z.record(z.string().max(64), z.record(z.string().max(120), z.array(z.string().max(80)).max(200))).default({}),
  // The answers for one document only, the documents somebody wrote in, and the version of each template they were read from.
  own: ownAnswersSchema.default({}),
  wording: keptWordingSchema.default({}),
  // A few letters for each document that was on the screen, by company then template (document-trace.ts).
  seen: z.record(z.string().max(64), z.record(z.string().max(64), z.string().max(16))).default({}),
  versions: z.record(z.string().max(64), z.number().int().min(1).max(2_147_483_647)).default({}),
  // Names this batch, so that a copy of its page cannot make its documents and envelopes a second time.
  sendKey: z.string().max(80).optional(),
  // The people are picked by the key of each record; a draft without this is from before (partDraftPicks).
  peopleBy: z.literal("record").optional(),
  pickedContacts: z
    .record(z.string().max(80), z.object({ key: z.string().max(80), name: z.string().max(300), roles: z.array(z.string().max(80)).max(20), sources: z.array(z.enum(["officers", "shareholders", "contacts"])).max(3), corporate: z.boolean() }))
    .default({}),
});

export const saveWizardDraftSchema = z.object({
  // Present when the person is saving over a draft they already have.
  id: z.string().min(1).max(60).optional(),
  // When the page last read or saved that draft: another window may have saved it since.
  seenAt: z.iso.datetime().optional(),
  // A draft with no template in it is empty: there is nothing to come back to.
  state: wizardStateSchema.refine((state) => state.templateIds.length > 0, { message: "Add at least one template before saving a draft." }),
});

export type WizardDraftState = z.output<typeof wizardStateSchema>;
