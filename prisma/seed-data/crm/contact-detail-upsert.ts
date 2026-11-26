import type { SeedDb } from "./types";

export async function upsertContactDetail(
  db: SeedDb,
  workspaceId: string,
  contactId: string,
  detailType: "EMAIL" | "PHONE",
  value: string,
  isPrimary: boolean,
): Promise<void> {
  const existing = await db.contactDetail.findFirst({
    where: { workspaceId, contactId, detailType },
    select: { id: true },
  });
  const fields = { value, label: "Work", isPrimary, displayOrder: isPrimary ? 0 : 1 };
  if (existing) {
    await db.contactDetail.update({ where: { id: existing.id }, data: fields });
  } else {
    await db.contactDetail.create({ data: { workspaceId, contactId, detailType, ...fields } });
  }
}
