import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { makeMembership } from "./make-membership";
import { makeRole } from "./make-role";
import { makeUser } from "./make-user";
import { makeWorkspace } from "./make-workspace";
import { personCtx } from "./person-ctx";
import { STAGE_TEST_GRANTS } from "./stage-test-grants";

// A workspace with one signed-in member, a company (Kopi Lane Holdings) with one primary contact (Mei Ling Tan, with an email).
export async function makeStageWorkspace(label: string, extraGrants: [string, PermissionAction][] = []) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [...STAGE_TEST_GRANTS, ...extraGrants]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
  const contact = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" } });
  await db.companyContact.create({ data: { workspaceId: ws.id, companyId: company.id, contactId: contact.id, relationship: "Director", isPrimary: true } });
  await db.contactDetail.create({ data: { workspaceId: ws.id, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true } });
  return { ws, role, user, company, contact, ctx: personCtx(user.id, ws.id, role.id) };
}
