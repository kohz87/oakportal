// Identity admin — raw client sanctioned by CONTRACTS §2 (pending)
import type { Ctx } from "@/lib/ctx/types";

// What the invite branches need, resolved once by inviteUser.
export type InviteContext = {
  ctx: Ctx;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  workspaceName: string;
  inviterName: string;
};

export type InviteUserResult = { userId: string; emailSent: boolean; addedExisting: boolean };
