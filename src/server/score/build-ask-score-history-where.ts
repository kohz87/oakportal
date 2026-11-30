import type { Prisma } from "@/generated/prisma/client";
import { escapeLike } from "@/lib/db/escape-like";

// The person's own Ask Score questions, hidden ones included, optionally narrowed to those whose question or answer holds the
// search text. createdById is the privacy rule: nobody sees another person's questions, whatever their role. The text is
// escaped, so "50%" and "client_id" match literally.
export function buildAskScoreHistoryWhere(userId: string, search: string): Prisma.ScoreJobLinkWhereInput {
  const text = escapeLike(search.trim());
  return {
    kind: "ASK_SCORE",
    createdById: userId,
    question: { not: null },
    ...(text === ""
      ? {}
      : { OR: [{ question: { contains: text, mode: "insensitive" } }, { answer: { contains: text, mode: "insensitive" } }] }),
  };
}
