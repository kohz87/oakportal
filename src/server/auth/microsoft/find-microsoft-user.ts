import type { Ctx } from "@/lib/ctx/types";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { db } from "@/lib/db/client";
import type { MicrosoftIdentity } from "./verify-id-token";
import type { MicrosoftRefusal } from "./refuse-microsoft-sign-in";

export type MicrosoftUserMatch =
  | { ok: true; user: { id: string; name: string }; ctx: Ctx; firstLink: boolean; workspaceIds: string[] }
  | { ok: false; reason: MicrosoftRefusal; userId?: string; workspaceIds?: string[] };

// The staff member a verified Microsoft account is. First by the stored account id (oid); if nobody has it, by the Microsoft sign-in name
// (preferred_username) against the staff email, only for a first link: firstLink then says the account id is still to be stored
// (linkMicrosoftAccount, in the sign-in's transaction). Only a person with an ACTIVE membership in an ACTIVE workspace that has sign-in on
// (workspaceIds) can match; anyone else is "no matching staff member", so one workspace's switch never signs in another workspace's staff.
// The session is for the workspace they used last if it qualifies, else their oldest qualifying one. A refusal that names a person
// carries only the workspaces they share with sign-in (workspaceIds). A user who already has another account id is refused. Never creates a user.
export async function findMicrosoftUser(identity: MicrosoftIdentity, signInWorkspaceIds: string[]): Promise<MicrosoftUserMatch> {
  const byOid = await db.user.findUnique({ where: { microsoftOid: identity.oid }, select: { id: true, name: true, status: true } });
  const found = byOid ?? (identity.email ? await db.user.findUnique({ where: { email: identity.email }, select: { id: true, name: true, status: true, microsoftOid: true } }) : null);
  if (!found) return { ok: false, reason: "no matching staff member" };
  const memberships = await db.membership.findMany({
    where: { userId: found.id, workspaceId: { in: signInWorkspaceIds }, status: "ACTIVE", workspace: { status: "ACTIVE" } },
    orderBy: { createdAt: "asc" },
    select: { workspaceId: true },
  });
  const shared = memberships.map((row) => row.workspaceId);
  if (shared.length === 0) return { ok: false, reason: "no matching staff member" };
  if ("microsoftOid" in found && found.microsoftOid !== null && found.microsoftOid !== identity.oid) {
    return { ok: false, reason: "linked to another Microsoft account", userId: found.id, workspaceIds: shared };
  }
  if (found.status !== "ACTIVE") return { ok: false, reason: "staff member is not active", userId: found.id, workspaceIds: shared };
  const recent = await db.session.findMany({ where: { userId: found.id, workspaceId: { in: shared } }, orderBy: { createdAt: "desc" }, take: 1, select: { workspaceId: true } });
  const ctx = await ctxForMembership(found.id, recent[0]?.workspaceId ?? shared[0] ?? "");
  if (!ctx) return { ok: false, reason: "no matching staff member", userId: found.id, workspaceIds: shared };
  return { ok: true, user: { id: found.id, name: found.name }, ctx, firstLink: !byOid, workspaceIds: shared };
}
