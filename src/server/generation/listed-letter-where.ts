import type { Prisma } from "@/generated/prisma/client";

// Every list, count and search of generated documents leaves out the letter an agreement keeps for itself while it was never made: nothing is in it, and it is on the agreement's own page. Once somebody wrote or
// made it, it can be found.
export function listedLetterWhere(): Prisma.GeneratedDocumentWhereInput {
  return { NOT: { status: "DRAFT", content: "", pdfFileId: null, serviceAgreement: { isNot: null } } };
}
