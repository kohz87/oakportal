import { db } from "@/lib/db/client";

// The version of a signer's page as it stands now, as the page's own routes pass it on with a consent or a refusal.
export async function sessionVersionOf(recipientId: string): Promise<number> {
  return (await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: recipientId }, select: { sessionVersion: true } })).sessionVersion;
}
