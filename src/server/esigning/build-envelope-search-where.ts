import { hasIdNumberText } from "@/lib/crypto/id-number/has-id-number-text";
import { escapeLike } from "@/lib/db/escape-like";

// The search part of the envelope list: the title, the company name, a current recipient's name, and a document's file name (so an envelope titled by a
// code is found by what is in it), and the short reference. A search that holds an ID number never looks at file names, so nobody can use the list to find out which
// file carries a given number. Null when nothing was typed.
export function buildEnvelopeSearchWhere(q: string | null | undefined): { OR: Record<string, unknown>[] } | null {
  if (!q) return null;
  const like = { contains: escapeLike(q), mode: "insensitive" as const };
  // The short reference shown on the list, with or without "Ref", finds its envelope.
  const reference = /^(?:ref\s+)?([a-z0-9]{6})$/i.exec(q.trim())?.[1];
  return {
    OR: [
      ...(reference ? [{ id: { endsWith: reference.toLowerCase() } }] : []),
      { title: like },
      { company: { is: { name: like } } },
      ...(hasIdNumberText(q) ? [] : [{ documents: { some: { fileName: like } } }]),
      { recipients: { some: { name: like, removedAt: null } } },
    ],
  };
}
