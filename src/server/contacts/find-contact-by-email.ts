import type { ScopedTx } from "@/lib/db/scoped-types";
import { canonicalText } from "./canonical-text";
import { comparableValue } from "./comparable-value";

// The live contact that holds an email, and whether its name is the one given ("same") or another ("other"). Null when no live contact holds it.
export async function findContactByEmail(
  tx: ScopedTx,
  email: string,
  name: string,
): Promise<{ kind: "same" | "other"; id: string; name: string } | null> {
  const target = comparableValue("EMAIL", email);
  const rows = await tx.contactDetail.findMany({
    where: { detailType: "EMAIL", deletedAt: null, contactId: { not: null }, value: { equals: email, mode: "insensitive" } },
    select: { contactId: true, value: true },
  });
  // The database match can be wider (_ and % are wildcards), so keep only the rows with the same email.
  const ids = rows.flatMap((row) => (row.contactId !== null && comparableValue("EMAIL", row.value) === target ? [row.contactId] : []));
  if (ids.length === 0) return null;
  const contacts = await tx.contact.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true, fullName: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  if (contacts.length === 0) return null;
  const key = (value: string) => canonicalText(value) || value.trim().toLowerCase();
  const sameName = contacts.find((contact) => key(contact.fullName) === key(name));
  if (sameName) return { kind: "same", id: sameName.id, name: sameName.fullName };
  const first = contacts[0]!;
  return { kind: "other", id: first.id, name: first.fullName };
}
