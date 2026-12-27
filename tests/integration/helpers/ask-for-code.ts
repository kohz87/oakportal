import { db } from "@/lib/db/client";

// Makes a signer of a sent envelope enter a one-time code. Tests have no email, and there an envelope that asks for one can't be sent (find-email-problems); this one was sent while email was set up.
export async function askForCode(recipientId: string): Promise<void> {
  await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: { requiresAccessCode: true, accessMode: "EMAIL_WITH_CODE" } });
}
