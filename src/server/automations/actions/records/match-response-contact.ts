import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { findContactIdsByEmail } from "@/server/intake/find-contact-ids-by-email";

export interface ResponseContactMatch {
  // Every live contact that matched, by email or by ID number, without repeats.
  contactIds: string[];
  // How they matched, in plain words, for the message when there is more than one.
  basis: "by email" | "by ID number" | "by email or ID number";
}

// Finds the contacts a response is about: the one with the respondent's email, and (when asked) the one with a matching ID number.
// The ID number is compared by the keyed hash stored when the response was submitted (DECISIONS 22): nothing is decrypted.
export async function matchResponseContact(
  ctx: Ctx,
  input: { respondentEmail: string | null; idNumberHash: string | null; contactMatch: "email" | "email_or_id" },
): Promise<ResponseContactMatch> {
  const byEmail = input.respondentEmail && input.respondentEmail.trim() !== "" ? await findContactIdsByEmail(ctx, input.respondentEmail) : [];
  const hash = input.contactMatch === "email_or_id" ? input.idNumberHash : null;
  const byId = hash
    ? (await getScopedDb(ctx).contact.findMany({ where: { idNumberHash: hash, deletedAt: null }, select: { id: true } })).map((row) => row.id)
    : [];
  const contactIds = [...new Set([...byEmail, ...byId])];
  const basis = byEmail.length > 0 && byId.length > 0 ? "by email or ID number" : byId.length > 0 ? "by ID number" : "by email";
  return { contactIds, basis };
}
