import type { Ctx } from "@/lib/ctx/types";
import type { SignerSource } from "../_lib/signer-source-types";
import { officerSignerSource } from "./officer-signer-source";

// One person who holds several posts at the company, as one signer row. The posts are joined in role order; the contact and email come from
// the first post that has a readable contact, so the person is saved once and every post is linked to that contact.
export async function officerPersonSource(
  ctx: Ctx,
  records: Parameters<typeof officerSignerSource>[1][],
  canReadContacts: boolean,
  companyId: string | null = null,
): Promise<SignerSource> {
  const sources = await Promise.all(records.map((record) => officerSignerSource(ctx, record, canReadContacts, companyId)));
  const first = sources[0]!;
  const linked =
    sources.find((source) => source.contactId !== null && !source.contactUnavailable) ??
    sources.find((source) => source.contactId !== null) ??
    sources.find((source) => source.contactUnavailable);
  const contactId = linked?.contactId ?? null;
  return {
    ...first,
    posts: [...new Set(sources.map((source) => source.role))].join(", "),
    officerIds: records.map((record) => record.id),
    contactId,
    email: linked?.email ?? "",
    address: sources.find((source) => source.address !== "")?.address ?? "",
    isCompany: sources.some((source) => source.isCompany === true),
    contactUnavailable: linked?.contactUnavailable ?? false,
    saveByDefault: sources.some((source) => source.saveByDefault !== false),
    // Some post has no contact yet, so saving the person also links that post to the contact.
    hasUnlinkedPost: contactId !== null && sources.some((source) => source.contactId === null && !source.contactUnavailable),
  };
}
