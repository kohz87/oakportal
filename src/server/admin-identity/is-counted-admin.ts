// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { isAdminRole } from "./is-admin-role";

// An Admin who can still sign in here: active account and membership, with a password. Only these count towards the last-Admin rule.
export function isCountedAdmin(input: {
  roleName: string;
  roleIsSystem: boolean;
  accountStatus: string;
  membershipStatus: string;
  hasPassword: boolean;
}): boolean {
  return isAdminRole({ name: input.roleName, isSystem: input.roleIsSystem }) && input.accountStatus === "ACTIVE" && input.membershipStatus === "ACTIVE" && input.hasPassword;
}
