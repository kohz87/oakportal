import { z } from "zod";
import { revealReasonSchema } from "@/lib/validation/reveal-reason-schema";
import { checkIdNumber } from "./check-id-number";
import { contactSortSchema } from "./contact-sort-keys";

export const contactTypeSchema = z.enum(["INDIVIDUAL", "CORPORATE"]);
export const identificationTypeSchema = z.enum(["NRIC", "FIN", "PASSPORT", "UEN", "OTHER"]);
export const contactGenderSchema = z.enum(["MALE", "FEMALE", "OTHER"]);
export const contactDetailTypeSchema = z.enum(["EMAIL", "PHONE", "WEBSITE", "OTHER"]);
export const duplicateDecisionSchema = z.enum(["DUPLICATE", "NOT_DUPLICATE"]);

const id = z.string().min(1).max(100);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+0-9 ()-]{6,20}$/;

export const listContactsSchema = z.object({
  search: z.string().trim().max(100).optional(),
  contactType: contactTypeSchema.optional(),
  limit: z.number().int().min(1).max(100).optional(),
  page: z.number().int().min(1).max(100000).optional(),
  sort: contactSortSchema.optional(),
  // Only the contacts linked to this company (the company picked in the top bar).
  companyId: id.optional(),
});

// A contact about to be added, checked against the existing ones.
export const findSimilarContactsSchema = z.object({
  fullName: z.string().trim().max(200),
  email: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(40).optional(),
});

export const getContactSchema = z.object({ contactId: id });

// The records shown side by side before a merge: the two contacts, or a few more when several are merged at once.
export const contactMergeSummariesSchema = z.object({ contactIds: z.array(id).min(2).max(20) });

const contactFieldsSchema = z.object({
  contactType: contactTypeSchema.optional(),
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
  fullName: z.string().trim().min(1).max(200),
  alias: z.string().trim().max(200).optional(),
  identificationType: identificationTypeSchema.optional(),
  idNumber: z.string().trim().max(40).optional(),
  nationality: z.string().trim().max(100).optional(),
  dateOfBirth: z.coerce.date().optional(),
  gender: contactGenderSchema.optional(),
  corporateName: z.string().trim().max(200).optional(),
  corporateUen: z.string().trim().max(20).optional(),
  fullAddress: z.string().trim().max(500).optional(),
});

const contactDetailFieldsSchema = z.object({
    detailType: contactDetailTypeSchema,
    value: z.string().trim().min(1).max(200),
    label: z.string().trim().max(60).optional(),
    description: z.string().trim().max(300).optional(),
    purposes: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
    isPrimary: z.boolean().default(false),
    isPoc: z.boolean().default(false),
});

function checkDetailValue(value: { detailType: string; value: string }, ctx: z.RefinementCtx) {
  if (value.detailType === "EMAIL" && !EMAIL_PATTERN.test(value.value)) {
    ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a valid email address." });
  }
  if (value.detailType === "PHONE" && !PHONE_PATTERN.test(value.value)) {
    ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a valid phone number." });
  }
}

// A detail typed on the create form: the same checks as addContactDetailSchema, without a contact id yet.
export const newContactDetailSchema = contactDetailFieldsSchema.superRefine(checkDetailValue);

export const addContactDetailSchema = contactDetailFieldsSchema.extend({ contactId: id }).superRefine(checkDetailValue);

// An email or phone used for one company only.
export const addContactCompanyDetailSchema = z
  .object({ contactId: id, companyId: id, detailType: z.enum(["EMAIL", "PHONE"]), value: z.string().trim().min(1).max(200), label: z.string().trim().max(60).optional() })
  .superRefine(checkDetailValue);

// The value and purpose of one saved detail. The value is checked for its type by the service, which knows the type.
export const updateContactDetailSchema = z.object({ detailId: id, value: z.string().trim().min(1).max(200), label: z.string().trim().max(60).optional() });

// An ID number needs its type, because uniqueness is per type.
export const createContactSchema = contactFieldsSchema
  .extend({ details: z.array(newContactDetailSchema).max(10).default([]) })
  .superRefine((value, ctx) => {
  if (value.idNumber && !value.identificationType) {
    ctx.addIssue({ code: "custom", path: ["identificationType"], message: "Choose the ID type for this number." });
  }
  checkIdNumber(value, ctx);
});

export const updateContactSchema = contactFieldsSchema.partial().extend({ contactId: id }).superRefine(checkIdNumber);

export const revealIdNumberSchema = z.object({ contactId: id, reason: revealReasonSchema });

export const linkContactSchema = z.object({
  companyId: id,
  contactId: id,
  relationship: z.string().trim().min(1).max(60),
  isPrimary: z.boolean().default(false),
  isPoc: z.boolean().default(false),
});

export const unlinkContactSchema = z.object({
  companyId: id,
  contactId: id,
  relationship: z.string().trim().min(1).max(60).optional(),
});

// The main email or phone on the edit form. detailId and expected are the saved detail the form was opened on and its value then, so a
// change made by someone else meanwhile is noticed. An empty value removes it. A value that is the saved one is not checked again.
export const contactFormDetailSchema = z
  .object({
    detailType: z.enum(["EMAIL", "PHONE"]),
    value: z.string().trim().max(200),
    detailId: id.nullable().optional(),
    expected: z.string().trim().max(200).default(""),
  })
  .superRefine((input, ctx) => {
    if (input.value !== "" && input.value !== input.expected) checkDetailValue(input, ctx);
  });

export const removeContactDetailSchema = z.object({ detailId: id });

export const findDuplicateContactsSchema = z.object({ contactId: id });

export const recordDuplicateDecisionSchema = z
  .object({
    leftContactId: id,
    rightContactId: id,
    decision: duplicateDecisionSchema,
    reason: z.string().trim().min(1).max(500),
  })
  .superRefine((value, ctx) => {
    if (value.leftContactId === value.rightContactId) {
      ctx.addIssue({ code: "custom", path: ["rightContactId"], message: "Choose two different contacts." });
    }
  });

export const mergeContactsSchema = z
  .object({
    masterContactId: id,
    sourceContactIds: z.array(id).min(1).max(20),
    idempotencyKey: z.string().trim().min(8).max(120),
    matchingReasons: z.array(z.string().trim().min(1).max(200)).max(10).default([]),
  })
  .superRefine((value, ctx) => {
    if (value.sourceContactIds.includes(value.masterContactId)) {
      ctx.addIssue({ code: "custom", path: ["sourceContactIds"], message: "The master contact cannot also be merged away." });
    }
    if (new Set(value.sourceContactIds).size !== value.sourceContactIds.length) {
      ctx.addIssue({ code: "custom", path: ["sourceContactIds"], message: "Each source contact can be listed once." });
    }
  });
