import type { ScopedTx } from "@/lib/db/scoped-types";
import { emailHasReached } from "./email-has-reached";
import { firstActiveSignerIds } from "./first-active-signers";

export type SigningMailKind = "invitation" | "your-turn" | "reminder";

// Which mail each of these signers is due now, for every path that mails a link again: a reminder only when an earlier email is
// known to have reached their current address; otherwise the invitation, or "your turn" for a later step. Asked in one place so
// the header reminder, the per-signer resend and the daily job cannot differ.
export async function loadSigningMailKinds(
  db: Pick<ScopedTx, "esigningEnvelopeEvent" | "esigningEnvelopeRecipient">,
  envelope: { id: string; signingOrder: string },
  recipientIds: string[],
): Promise<Map<string, SigningMailKind>> {
  const [events, signers] = await Promise.all([
    db.esigningEnvelopeEvent.findMany({
      where: { envelopeId: envelope.id, recipientId: { in: recipientIds } },
      select: { recipientId: true, action: true, metadata: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, removedAt: null },
      select: { id: true, type: true, signingOrder: true, signingGroup: true },
    }),
  ]);
  const first = new Set(firstActiveSignerIds(envelope.signingOrder, signers));
  return new Map(
    recipientIds.map((id) => {
      const reached = emailHasReached(events.filter((event) => event.recipientId === id));
      return [id, reached ? "reminder" : first.has(id) ? "invitation" : "your-turn"];
    }),
  );
}
