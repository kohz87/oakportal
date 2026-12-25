import type { PrismaClient } from "../../../src/generated/prisma/client";
import { inOfficeWhere } from "../../../src/server/companies/in-office-where";
import type { SeedSigner } from "./make-envelope";

// The directors a seeded company has now, as signers tied to their records, so their boxes go on their own signature blocks.
export async function findDirectors(db: PrismaClient, workspaceId: string, companyId: string): Promise<SeedSigner[]> {
  const directors = await db.companyOfficer.findMany({
    where: { workspaceId, companyId, role: "DIRECTOR", contactId: { not: null }, ...inOfficeWhere() },
    select: { id: true, name: true, contactId: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  if (directors.length === 0) throw new Error("Seed bug: the company has no director to sign; seed the officers first");
  return Promise.all(
    directors.map(async ({ id, name, contactId }) => {
      const email = await db.contactDetail.findFirst({ where: { workspaceId, contactId, detailType: "EMAIL", isPrimary: true }, select: { value: true } });
      if (!email) throw new Error("Seed bug: director " + name + " has no email; seed the contacts first");
      return { name, email: email.value, role: "Director", officerId: id, contactId };
    }),
  );
}
