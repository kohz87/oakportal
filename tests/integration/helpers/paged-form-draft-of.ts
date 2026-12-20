import { db } from "@/lib/db/client";
import { hashFormToken } from "@/server/forms/hash-form-token";

// The stored draft row for a draft token.
export async function draftOf(token: string | null) {
  return db.formDraft.findUniqueOrThrow({ where: { draftTokenHash: hashFormToken(token ?? "") } });
}
