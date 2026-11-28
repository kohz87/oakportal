// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { ConflictError } from "@/lib/errors";
import { countActiveAdmins } from "./count-active-admins";
import { guardLastAdminMessage } from "./last-admin-message";
import { leavesNoAdmin } from "./guard-last-admin";
import { isCountedAdmin } from "./is-counted-admin";
import type { IdentityClient } from "./identity-client";
import type { LoadedMember } from "./load-member";

// Refuses a change that would leave the workspace with no active Admin who can sign in.
export async function assertAdminRemains(
  client: IdentityClient,
  workspaceId: string,
  before: LoadedMember,
  countedAfter: boolean,
): Promise<void> {
  const countedBefore = isCountedAdmin(before);
  if (!countedBefore || countedAfter) return;
  const countedAdmins = await countActiveAdmins(client, workspaceId);
  if (leavesNoAdmin({ countedBefore, countedAfter, countedAdmins })) throw new ConflictError(guardLastAdminMessage);
}
