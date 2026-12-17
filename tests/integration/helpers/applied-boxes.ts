import { db } from "@/lib/db/client";

// The answers a signer would post for every signature and initials box of their recipient, as "on". The route posts use the
// prefix "field-", and the service calls use the bare box ids.
export async function appliedBoxes(recipientId: string, prefix = ""): Promise<Record<string, "on">> {
  const rows = await db.esigningDocumentFieldDefinition.findMany({
    where: { recipientId, type: { in: ["SIGNATURE", "INITIALS"] } },
    select: { id: true },
  });
  return Object.fromEntries(rows.map((row): [string, "on"] => [prefix + row.id, "on"]));
}
