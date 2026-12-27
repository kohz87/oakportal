import { z } from "zod";
import type { FieldType } from "@/lib/templates/fields/field-spec";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { fieldKeySchema, personKeySchema, personListSchema, sectionIdSchema, signatureIdSchema } from "@/lib/templates/sections/oak-node-schemas";
import { sectionNodeSchema } from "@/lib/templates/sections/sectioned-doc-schema";
import { MAX_JSON_CHARS, storableJsonSchema } from "@/lib/templates/sections/storable-json-schema";
import { findLiveStateProblem } from "./find-live-state-problem";

// GeneratedDocument.liveState and GeneratedDocumentVersion.liveState: the values, sections and people of a live document. The text itself
// is in contentJson, which holds only the keys. Strict and unchanging, like the node schemas. A blank value is always "", never null.

// Where a value came from. "person": somebody typed it; "service": a fee on the company's services.
export const LIVE_SOURCES = ["company", "contact", "firm", "person", "batch", "form", "agreement", "service", "date"] as const;
// What decided a section, in the order they win.
export const SECTION_DECIDERS = ["required", "person", "batch", "rule", "default"] as const;

// Every question type. A type added to FieldType must be added here to compile.
const FIELD_TYPE_SET = {
  text: true, textarea: true, date: true, time: true, number: true, currency: true, boolean: true, choice: true, person: true, fee: true,
} as const satisfies Record<FieldType, true>;
export type LiveFieldType = keyof typeof FIELD_TYPE_SET;
export const LIVE_FIELD_TYPES = Object.keys(FIELD_TYPE_SET) as LiveFieldType[];

// Whose ID number a masked value is, so the full one can be read again at printing. "typed:<id>" is a number a person typed: no record holds
// it, so the document's batch item does (typedIds).
export const idKeySchema = z.string().max(100).regex(/^(officer|shareholder|contact|typed):[A-Za-z0-9_-]+$/, "This ID number's owner is not valid.");
const valueSchema = z.string().max(20_000);
const sourceSchema = z.enum(LIVE_SOURCES);

export const liveFieldSchema = z.strictObject({
  value: valueSchema,
  type: z.enum(LIVE_FIELD_TYPES),
  label: z.string().max(300),
  // A choice's options, copied from the template so the question still works after the template changes. Empty for other types. One that reads
  // otherwise than it prints has a label.
  options: z.array(z.union([z.string().max(200), z.strictObject({ value: z.string().max(200), label: z.string().max(200) })])).max(200),
  source: sourceSchema,
  // The record it was copied from, in words ("Kopi Lane Holdings"). Null when there is nothing to add.
  sourceNote: z.string().max(300).nullable(),
  // Set when the value is a masked ID number.
  idKey: idKeySchema.nullable(),
  at: z.iso.datetime(),
  // The user who set it; null when a job did.
  byId: z.string().min(1).max(64).nullable(),
  // The template names this question as the one that holds the document's financial year.
  documentYear: z.literal(true).optional(),
  // What its box says under it, and whether it may stay blank: then nothing prints and nobody is told of it.
  help: z.string().max(300).optional(),
  optional: z.literal(true).optional(),
});
// A question asked about each listed person ("item.shares"), when the text it was made in names it: what it is called, whether it may stay blank, and what is asked.
const itemFieldSchema = liveFieldSchema.pick({ label: true, optional: true }).extend({ type: liveFieldSchema.shape.type.optional() });

const deciderSchema = z.enum(SECTION_DECIDERS);
// A repeated section keeps its unfilled pattern here, so a person added later gets a fresh copy. Null when it does not repeat.
const patternSchema = sectionNodeSchema.nullable();
// The types make the two broken cases impossible: a section that is on with a parked copy, or off with its text lost.
export const liveSectionSchema = z.discriminatedUnion("on", [
  z.strictObject({ on: z.literal(true), by: deciderSchema, parked: z.null(), pattern: patternSchema }),
  z.strictObject({ on: z.literal(false), by: deciderSchema.exclude(["required"]), parked: sectionNodeSchema, pattern: patternSchema }),
]);

export const livePersonSchema = z.strictObject({
  key: personKeySchema,
  idKey: idKeySchema.nullable(),
  // Set when somebody typed another person in their place: key still names the record they were read from, but this person is not that record.
  // It is made anew each time, so the signature lines of the person before never pass for theirs.
  other: signatureIdSchema.optional(),
  // A field has an idKey of its own only for an ID number typed over the record's.
  fields: z.record(fieldKeySchema, z.strictObject({ value: valueSchema, source: sourceSchema, idKey: idKeySchema.startsWith("typed:").optional() })),
});

// A person taken out of the document, with their copy of each repeated section, by that section's id.
export const removedPersonSchema = livePersonSchema.extend({ parked: z.record(sectionIdSchema, sectionNodeSchema) });

const agreementText = z.string().max(2_000);
// The agreement an engagement letter was made for, as it was read last: what its services, fee table and companies print. The scope of work is
// HTML that was cleaned here, so it is never taken from a browser (find-live-change-problem.ts).
export const liveAgreementSchema = z.strictObject({
  entities: z.array(z.strictObject({ id: z.string().max(100), name: agreementText, uen: agreementText })).max(500),
  services: z
    .array(
      z.strictObject({
        id: z.string().max(100),
        name: agreementText,
        // As much as the whole letter may hold: a standard clause alone may be larger than any smaller limit here.
        html: z.string().max(MAX_JSON_CHARS),
        fees: z.array(z.strictObject({ entityId: z.string().max(100), description: agreementText, amountText: agreementText, wholeAmountText: agreementText })).max(2_000),
      }),
    )
    .max(500),
}) satisfies z.ZodType<OakDocAgreement>;

export const liveStateSchema = storableJsonSchema.pipe(
  z
    .strictObject({
      v: z.literal(1),
      fields: z.record(fieldKeySchema, liveFieldSchema),
      // The order of the questions and of the sections. A Postgres JSON column sorts the keys of an object, so order is never read from them.
      fieldOrder: z.array(fieldKeySchema),
      sections: z.record(sectionIdSchema, liveSectionSchema),
      sectionOrder: z.array(sectionIdSchema),
      people: z.record(personListSchema, z.array(livePersonSchema)),
      removedPeople: z.record(personListSchema, z.array(removedPersonSchema)),
      // Where everybody of a list stands, also whoever is switched off, once somebody moved or switched one (people/people-order.ts).
      peopleOrder: z.record(personListSchema, z.array(personKeySchema).max(2_000)).optional(),
      // Only in an engagement letter.
      agreement: liveAgreementSchema.optional(),
      // Its template says that a detail a listed person does not have prints nothing (templates/empty-details/).
      emptyDetails: z.literal("nothing").optional(),
      itemFields: z.record(fieldKeySchema, itemFieldSchema).optional(),
      // The section above the place its template keeps for resolutions, also once that place is gone: the headline they stand under (sections/no-resolution-need.ts).
      resolutionsUnder: sectionIdSchema.optional(),
    })
    .superRefine((state, ctx) => {
      const problem = findLiveStateProblem(state);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
);

export type LiveSource = (typeof LIVE_SOURCES)[number];
export type SectionDecider = (typeof SECTION_DECIDERS)[number];
export type LiveField = z.infer<typeof liveFieldSchema>;
export type LiveItemFields = NonNullable<LiveState["itemFields"]>;
export type LiveSection = z.infer<typeof liveSectionSchema>;
export type LivePerson = z.infer<typeof livePersonSchema>;
export type RemovedPerson = z.infer<typeof removedPersonSchema>;
export type LiveState = z.infer<typeof liveStateSchema>;
