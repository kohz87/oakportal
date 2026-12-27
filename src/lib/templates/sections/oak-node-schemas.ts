import { z } from "zod";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { OFFICER_POSTS } from "@/lib/templates/repeats/officer-posts";
import { signaturePlaceSchema } from "@/lib/templates/signatures/signature-place-schema";
import { agreementAttrsSchema } from "./agreement-attrs-schema";
import { OAK_SECTION } from "./oak-section-name";

// The shared contract of sectioned templates and live documents: the attributes of the five Oakportal nodes in the editor JSON.
// Every schema is strict and changes nothing (no trimming, no defaults), so what parses is stored exactly as it was sent.

// The node names in contentJson.
export { OAK_SECTION } from "./oak-section-name";
export const OAK_FIELD = "oakField";
export const OAK_REF = "oakRef";
export const OAK_SIGNATURE = "oakSignature";
export const OAK_AGREEMENT = "oakAgreement";

export type { SignaturePlace } from "@/lib/templates/signatures/signature-place-schema";

export const SECTION_USES = ["required", "on", "off"] as const;
export const SECTION_REPEATS = ["directors", "shareholders", "contacts", "resolutions", "signers", "authorisedRepresentatives", "officers"] as const;
export const SIGNATURE_FIELDS = ["signature", "name", "date"] as const;
// Whose signature a block of an engagement letter is for: the firm's, the client's on the letter or on a statement of work, or a specimen of an
// authorised representative's.
export const SIGNATURE_PURPOSES = ["provider", "clientAcceptance", "statementOfWork", "specimen"] as const;

// The rule operators are those evaluateCondition decides; the type stops the two lists from drifting apart.
type RuleOperator = OakDocCondition["operator"];
const TRUTHY = "truthy" satisfies RuleOperator;
const COMPARE = ["equals", "notEquals"] as const satisfies readonly Exclude<RuleOperator, typeof TRUTHY>[];

// Neither can be "__proto__" or start with a symbol, so both are safe as keys of a stored object.
export const sectionIdSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/, "This section's id is not valid.");
// The same keys a {{field}} token may name.
export const fieldKeySchema = z.string().max(200).regex(/^[A-Za-z][\w.]*$/, "This field's key is not valid.");
// A list of people (or resolutions) and one entry's key in it. The key never changes while the document lives.
export const personListSchema = z.string().max(100).regex(/^[A-Za-z][\w.]*$/, "This list's name is not valid.");
export const personKeySchema = z.string().min(1).max(100);

export const sectionRuleSchema = z.discriminatedUnion("op", [
  z.strictObject({ field: fieldKeySchema, op: z.literal(TRUTHY) }),
  z.strictObject({ field: fieldKeySchema, op: z.enum(COMPARE), value: z.string().max(500) }),
]);

export const sectionAttrsSchema = z.strictObject({
  id: sectionIdSchema,
  title: z.string().max(200),
  use: z.enum(SECTION_USES),
  rule: sectionRuleSchema.nullable(),
  numbered: z.boolean(),
  // Its number has a full stop, "1.", as Word numbers resolutions. The editor writes null for a number without one; it is not stored (drop-empty-looks.ts).
  numberStop: z.boolean().nullable().optional(),
  pageBreakBefore: z.boolean(),
  repeat: z.enum(SECTION_REPEATS).nullable(),
  // For a section that repeats for officers: only those who hold one of these posts. The editor writes null for none; it is not stored (drop-empty-looks.ts).
  posts: z.array(z.enum(OFFICER_POSTS)).min(1).refine((posts) => new Set(posts).size === posts.length).nullable().optional(),
  // The id of the numbered section whose heading stands above it: the two are one section of every list (parts/head-ids.ts). The editor writes null for none; it is not stored (drop-empty-looks.ts).
  partOf: sectionIdSchema.nullable().optional(),
});

const listedPersonSchema = z.strictObject({ list: personListSchema, key: personKeySchema });

export const fieldAttrsSchema = z.strictObject({
  key: fieldKeySchema,
  person: listedPersonSchema.nullable(),
});

export const refAttrsSchema = z.strictObject({ sectionId: sectionIdSchema });

// Which signature block of its section one is. Made once and never given to another block, so a signature box stays with its line.
export const signatureIdSchema = z.string().regex(/^[a-z0-9]{1,40}$/, "This signature block's id is not valid.");

export const signatureAttrsSchema = z.strictObject({
  role: z.string().max(200),
  fields: z
    .array(z.enum(SIGNATURE_FIELDS))
    .min(1, "A signature block needs at least one line.")
    .refine((fields) => new Set(fields).size === fields.length, "A signature block lists each line once."),
  purpose: z.enum(SIGNATURE_PURPOSES).nullable().optional(),
  // Where the line to sign on stands, for a block made from a Word file. The editor writes null for none; it is not stored (drop-empty-looks.ts).
  place: signaturePlaceSchema.nullable().optional(),
  // Only in a live document (name-signatures.ts). person is whose block it is when an {{#each}} wrote it out.
  id: signatureIdSchema.optional(),
  person: listedPersonSchema.nullable().optional(),
});

export const OAK_NODE_ATTRS = {
  [OAK_SECTION]: sectionAttrsSchema,
  [OAK_FIELD]: fieldAttrsSchema,
  [OAK_REF]: refAttrsSchema,
  [OAK_SIGNATURE]: signatureAttrsSchema,
  [OAK_AGREEMENT]: agreementAttrsSchema,
} as const;

export type SectionUse = (typeof SECTION_USES)[number];
export type SectionRepeat = (typeof SECTION_REPEATS)[number];
export type SignaturePurpose = (typeof SIGNATURE_PURPOSES)[number];
export type SignatureField = (typeof SIGNATURE_FIELDS)[number];
export type SectionRule = z.infer<typeof sectionRuleSchema>;
export type SectionAttrs = z.infer<typeof sectionAttrsSchema>;
export type FieldAttrs = z.infer<typeof fieldAttrsSchema>;
export type SignatureAttrs = z.infer<typeof signatureAttrsSchema>;
