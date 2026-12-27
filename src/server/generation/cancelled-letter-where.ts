import type { Prisma } from "@/generated/prisma/client";

// The letter of an agreement that was cancelled before it was in force: it is listed under Archived, whatever its own status, and says so. One of an agreement that was in force stays where it is, also once it is
// terminated.
export function cancelledLetterWhere(): Prisma.GeneratedDocumentWhereInput {
  return { serviceAgreement: { is: { status: "CANCELLED", activatedAt: null } } };
}
