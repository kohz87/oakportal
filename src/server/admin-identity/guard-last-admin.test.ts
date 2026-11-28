// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { describe, expect, it } from "vitest";
import { leavesNoAdmin } from "./guard-last-admin";
import { isCountedAdmin } from "./is-counted-admin";

const admin = { roleName: "Admin", roleIsSystem: true, accountStatus: "ACTIVE", membershipStatus: "ACTIVE", hasPassword: true };

describe("isCountedAdmin", () => {
  it("counts an active system Admin with a password", () => {
    expect(isCountedAdmin(admin)).toBe(true);
  });

  it("does not count a custom role named Admin, a suspended account or a passwordless one", () => {
    expect(isCountedAdmin({ ...admin, roleIsSystem: false })).toBe(false);
    expect(isCountedAdmin({ ...admin, accountStatus: "DISABLED" })).toBe(false);
    expect(isCountedAdmin({ ...admin, membershipStatus: "SUSPENDED" })).toBe(false);
    expect(isCountedAdmin({ ...admin, hasPassword: false })).toBe(false);
    expect(isCountedAdmin({ ...admin, roleName: "Staff" })).toBe(false);
  });
});

describe("leavesNoAdmin", () => {
  it("refuses when the last counted Admin is removed or demoted", () => {
    expect(leavesNoAdmin({ countedBefore: true, countedAfter: false, countedAdmins: 1 })).toBe(true);
  });

  it("allows the removal when another counted Admin remains", () => {
    expect(leavesNoAdmin({ countedBefore: true, countedAfter: false, countedAdmins: 2 })).toBe(false);
  });

  it("allows any change that keeps the person counted, or that does not touch an Admin", () => {
    expect(leavesNoAdmin({ countedBefore: true, countedAfter: true, countedAdmins: 1 })).toBe(false);
    expect(leavesNoAdmin({ countedBefore: false, countedAfter: false, countedAdmins: 0 })).toBe(false);
  });
});
