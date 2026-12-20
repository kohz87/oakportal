import { Prisma } from "@/generated/prisma/client";

// Drafts the person saved. A carry draft (made by Continue or Back on a paged form, only to take answers to the next page)
// is left out of what staff see: the drafts table, the drop-off figures and the draft counts.
export const SAVED_DRAFTS_ONLY: Prisma.FormDraftWhereInput = {
  OR: [{ metadata: { equals: Prisma.DbNull } }, { metadata: { path: ["carryOnly"], equals: Prisma.DbNull } }, { metadata: { path: ["carryOnly"], equals: false } }],
};
