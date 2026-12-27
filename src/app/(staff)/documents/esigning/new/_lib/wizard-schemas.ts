import { z } from "zod";

export const idSchema = z.string().min(1).max(64);
const nameSchema = z.string().trim().min(1, "Give a name.").max(200);
const groupSchema = z.enum(["A", "B", "C", "D"]);
const kindSchema = z.enum(["SIGNATURE", "INITIALS", "DATE_SIGNED", "NAME", "TEXT", "CHECKBOX"]);
const orderSchema = z.enum(["Parallel", "Sequential", "Groups"]);

export const addDocumentSchema = z.object({
  envelopeId: idSchema.nullable(),
  companyId: idSchema.nullable(),
  source: z.enum(["VAULT", "GENERATED"]),
  documentId: idSchema,
  name: z.string().trim().min(1).max(300),
  // The title typed before the first document; empty means name the envelope from the document.
  title: z.string().trim().max(200).optional(),
});

export const removeDocumentSchema = z.object({
  envelopeId: idSchema,
  envelopeDocumentId: idSchema,
});

export const signerSourcesSchema = z.object({
  companyId: idSchema.nullable(),
  // The envelope's company when only contacts are searched.
  forCompanyId: idSchema.nullable().optional(),
  query: z.string().trim().max(120),
});

export const recipientSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.enum(["SIGNER", "CC"]),
  name: nameSchema,
  email: z.string().trim().max(254),
  role: z.string().trim().max(120),
  address: z.string().trim().max(400),
  contactId: idSchema.nullable(),
  officerId: idSchema.nullable(),
  group: groupSchema,
  order: z.number().int().min(1).max(200),
  requiresAccessCode: z.boolean(),
});

export const recipientsPayloadSchema = z.object({
  envelopeId: idSchema,
  signingOrder: orderSchema,
  recipients: z.array(recipientSchema).max(100),
});

export const fieldSchema = z.object({
  key: z.string().min(1).max(64),
  documentId: idSchema,
  page: z.number().int().min(1).max(1000),
  signerId: idSchema,
  kind: kindSchema,
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0).max(1),
  height: z.number().min(0).max(1),
  required: z.boolean(),
  label: z.string().max(100),
  chosen: z.literal(true).optional(),
});

const seenSchema = z.record(idSchema, z.string().max(64));

export const fieldsPayloadSchema = z.object({
  envelopeId: idSchema,
  // The documents as the page showed them (document-hashes.ts).
  seen: seenSchema,
  fields: z.array(fieldSchema).max(2000),
});

export const deliverySchema = z
  .object({
    method: z.enum(["link", "email"]),
    subject: z.string().max(200),
    message: z.string().max(4000),
    access: z.enum(["link", "code"]),
    expiryDays: z.number().int().min(-1).max(365),
    fixedExpiresAt: z.iso.datetime().nullable().optional(),
    remindersOn: z.boolean(),
    everyDays: z.number().int().min(1).max(30),
    maxReminders: z.number().int().min(1).max(20),
    remindBeforeDays: z.number().int().min(1).max(60).nullable(),
    notifySignersOnCompletion: z.boolean(),
    copyCcOnCompletion: z.boolean(),
    saveToSharePoint: z.boolean(),
  })
  // "Keep the fixed date" without a date would otherwise be saved as Never.
  .refine((delivery) => delivery.expiryDays !== -1 || Boolean(delivery.fixedExpiresAt), { path: ["expiryDays"], message: "Choose an expiry." });

export const deliveryPayloadSchema = recipientsPayloadSchema.extend({
  delivery: deliverySchema,
});

export const sendPayloadSchema = deliveryPayloadSchema.extend({ seen: seenSchema });

export const documentVisibilitySchema = z.object({
  envelopeId: idSchema,
  envelopeDocumentId: idSchema,
  visibility: z.enum(["EVERYONE", "SIGNERS_ONLY"]),
});

export const draftCompanySchema = z.object({
  envelopeId: idSchema,
  companyId: idSchema.nullable(),
});

export const draftTitleSchema = z.object({
  envelopeId: idSchema,
  title: z.string().trim().min(1, "Give the envelope a title.").max(200),
});

export const envelopeIdSchema = z.object({ envelopeId: idSchema });
