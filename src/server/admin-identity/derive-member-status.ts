// Identity admin — raw client sanctioned by CONTRACTS §2
export type MemberStatus = "ACTIVE" | "INVITED" | "SUSPENDED";

// Invited people are ACTIVE accounts that have never set a password or signed in; the schema has no state for them.
// Suspended means this workspace suspended the membership, or the whole account is disabled (accounts disabled before
// per-workspace suspension existed).
export function deriveMemberStatus(input: {
  accountStatus: string;
  membershipStatus: string;
  hasPassword: boolean;
  lastLoginAt: Date | null;
}): MemberStatus {
  if (input.membershipStatus === "SUSPENDED" || input.accountStatus === "DISABLED") return "SUSPENDED";
  if (input.accountStatus === "INVITED") return "INVITED";
  if (!input.hasPassword && input.lastLoginAt === null) return "INVITED";
  return "ACTIVE";
}
