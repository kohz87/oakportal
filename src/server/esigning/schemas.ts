import { z } from "zod";
import { internalId } from "@/lib/validation/internal-id";
import { optionalText } from "./optional-text";
import { keptText } from "./kept-text";
import { ENVELOPE_SORT_KEYS } from "./envelope-sort-keys";

const id = z.string().trim().min(1).max(64);
const optionalId = id.nullish().transform((value) => value ?? null);
const optionalEmail = z
  .union([z.literal(""), z.email("Enter a valid email address.").max(254)])
  .nullish()
  .transform((value) => (value ? value : null));
const unit = z.number().min(0).max(1);
const unitPositive = z.number().gt(0).max(1);

export const SIGNING_ORDERS = ["PARALLEL", "SEQUENTIAL", "GROUPS"] as const;
export const GROUP_LETTERS = ["A", "B", "C", "D"] as const;
// Signers and copies together, on one envelope.
export const MAX_RECIPIENTS = 50;
export const RECIPIENT_TYPES = ["SIGNER", "CC"] as const;
export const DELIVERY_METHODS = ["SHARE_LINK", "EMAIL"] as const;
export const FIELD_TYPES = ["SIGNATURE", "INITIALS", "DATE_SIGNED", "NAME", "TEXT", "CHECKBOX", "COMPANY", "TITLE"] as const;
export const ENVELOPE_STATUSES = ["DRAFT", "SENT", "IN_PROGRESS", "COMPLETED", "VOIDED", "DECLINED", "EXPIRED"] as const;
export const ENVELOPE_TABS = ["all", "draft", "attn", "wait", "done", "void"] as const;

export const createEnvelopeDraftSchema = z.object({
  title: z.string().trim().min(1, "Give the envelope a title.").max(200),
  companyId: optionalId,
  message: optionalText(2000),
});

export const companyEnvelopeChoicesSchema = z.object({ companyId: id });

const vaultSource = z.object({ kind: z.literal("VAULT"), vaultDocumentId: id });
const generatedSource = z.object({ kind: z.literal("GENERATED"), generatedDocumentId: id });
const uploadSource = z.object({
  kind: z.literal("UPLOAD"),
  file: z.object({
    name: z.string().trim().min(1, "The file needs a name.").max(200),
    type: z.string().max(200).optional(),
    bytes: z.instanceof(Uint8Array),
  }),
});

// A file the server itself read from SharePoint (never bytes or IDs typed by the browser): the library and item it came from are kept as provenance.
const sharePointSource = z.object({
  kind: z.literal("SHAREPOINT"),
  driveId: internalId(512),
  itemId: internalId(512),
  file: uploadSource.shape.file,
});

export const addEnvelopeDocumentSchema = z.object({
  envelopeId: id,
  source: z.discriminatedUnion("kind", [vaultSource, generatedSource, uploadSource, sharePointSource]),
  visibility: z.enum(["EVERYONE", "SIGNERS_ONLY"]).default("EVERYONE"),
  // It goes along to be read: no signature is asked on it.
  toRead: z.boolean().default(false),
});

export const removeEnvelopeDocumentSchema = z.object({ envelopeId: id, envelopeDocumentId: id });

const recipientInput = z.object({
  id: id.optional(),
  name: z.string().trim().min(1, "Enter a name for each signer.").max(200),
  email: optionalEmail,
  role: optionalText(100),
  address: optionalText(500),
  contactId: optionalId,
  officerId: optionalId,
  type: z.enum(RECIPIENT_TYPES),
  group: z.enum(GROUP_LETTERS).nullish().transform((value) => value ?? null),
  order: z.number().int().min(1).max(50).nullish().transform((value) => value ?? null),
  requiresAccessCode: z.boolean().default(false),
  documentIds: z.array(id).max(100).default([]),
});

export const setEnvelopeRecipientsSchema = z.object({
  envelopeId: id,
  signingOrder: z.enum(SIGNING_ORDERS),
  recipients: z.array(recipientInput).max(MAX_RECIPIENTS),
});

const fieldInput = z
  .object({
    id: id.optional(),
    envelopeDocumentId: id,
    recipientId: id,
    page: z.number().int().min(1).max(500),
    x: unit,
    y: unit,
    width: unitPositive,
    height: unitPositive,
    type: z.enum(FIELD_TYPES),
    required: z.boolean().default(true),
    label: optionalText(100),
    // A person said that this recipient signs there.
    chosen: z.literal(true).optional(),
  })
  .refine((field) => field.x + field.width <= 1.0001 && field.y + field.height <= 1.0001, "A field must stay inside its page.");

// The documents as a page showed them: the fingerprint of each, by its id in the envelope (assertDocumentsSeen).
const seenDocuments = z.record(id, z.string().max(64));

export const setEnvelopeFieldsSchema = z.object({
  envelopeId: id,
  seen: seenDocuments.optional(),
  fields: z.array(fieldInput).max(1000),
});

export const envelopeOnlySchema = z.object({ envelopeId: id });
export const sendEnvelopeSchema = z.object({ envelopeId: id, seen: seenDocuments.optional() });
export const signNowSchema = z.object({ envelopeId: id, mode: z.enum(["auto", "hand"]) });

export const setEnvelopeDocumentVisibilitySchema = z.object({
  envelopeId: id,
  envelopeDocumentId: id,
  visibility: z.enum(["EVERYONE", "SIGNERS_ONLY"]),
});

// Only the fields that are given change. companyId null makes the envelope ad hoc; message "" clears it.
export const updateEnvelopeDraftSchema = z.object({
  envelopeId: id,
  title: z.string().trim().min(1, "Give the envelope a title.").max(200).optional(),
  companyId: id.nullable().optional(),
  message: keptText(2000),
});

// Omitted email text stays as it is; an empty string clears it.
export const setEnvelopeDeliverySchema = z.object({
  envelopeId: id,
  deliveryMethod: z.enum(DELIVERY_METHODS),
  emailSubject: keptText(200),
  emailMessage: keptText(2000),
  // Days from the moment of sending; when given, expiresAt is not used. expiresAt is a fixed date kept from an older draft.
  expiryDays: z.number().int().min(1).max(365).nullish().transform((value) => value ?? null),
  expiresAt: z.date().nullish().transform((value) => value ?? null),
  // The older on/off form of the reminder before expiry (2 days), still accepted from agents and stored input.
  remindBeforeExpiry: z.boolean().default(false),
  // Days before the expiry for that one reminder; null turns it off. Given, it wins over remindBeforeExpiry.
  remindBeforeDays: z.number().int().min(1).max(60).nullable().optional(),
  remindersEnabled: z.boolean(),
  reminderEveryDays: z.number().int().min(1).max(60).nullish().transform((value) => value ?? null),
  reminderMaxCount: z.number().int().min(1).max(50).nullish().transform((value) => value ?? null),
  notifySignersOnCompletion: z.boolean(),
  copyCcOnCompletion: z.boolean(),
  /** Not used: the certificate goes with the signed documents to everyone. Still accepted from older callers. */
  attachCertificate: z.boolean().optional(),
  // Not used: signed copies are filed whenever SharePoint is switched on (the filing rows say what happened). Still accepted, and stored when given.
  saveToSharePoint: z.boolean().optional(),
});

export const recipientRefSchema = z.object({ envelopeId: id, recipientId: id });

export const voidEnvelopeSchema = z.object({
  envelopeId: id,
  // Optional: a blank reason is stored as null and shown as "No reason given".
  reason: z.string().trim().max(500).optional().transform((value) => (value ? value : null)),
});

export const fixRecipientEmailSchema = z.object({
  envelopeId: id,
  recipientId: id,
  email: z.string().trim().pipe(z.email("Enter a valid email address.").max(254)),
});

export const setEnvelopeDocumentOrderSchema = z.object({ envelopeId: id, envelopeDocumentIds: z.array(id).min(1).max(100) });

export const envelopeDocumentRefSchema = z.object({ envelopeId: id, envelopeDocumentId: id });

export const issuedArtifactRefSchema = z.object({ envelopeId: id, artifactId: id });

export const listEnvelopesSchema = z.object({
  status: z.enum([...ENVELOPE_STATUSES, ...ENVELOPE_TABS]).nullish().transform((value) => value ?? null),
  companyId: optionalId,
  q: optionalText(200),
  // The list's Company search: a part of the company name.
  companyName: optionalText(200),
  page: z.number().int().min(1).nullish().transform((value) => value ?? 1),
  // A column sort of the list (see ENVELOPE_SORT_KEYS); without it the newest come first.
  sort: z.object({ key: z.enum(ENVELOPE_SORT_KEYS), dir: z.enum(["asc", "desc"]) }).optional(),
});
