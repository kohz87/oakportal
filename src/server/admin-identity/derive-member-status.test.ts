// Identity admin — raw client sanctioned by CONTRACTS §2
import { describe, expect, it } from "vitest";
import { deriveMemberStatus } from "./derive-member-status";

const base = { accountStatus: "ACTIVE", membershipStatus: "ACTIVE", hasPassword: true, lastLoginAt: new Date() };

describe("deriveMemberStatus", () => {
  it("shows a suspended membership as suspended, whatever else it has", () => {
    expect(deriveMemberStatus({ ...base, membershipStatus: "SUSPENDED" })).toBe("SUSPENDED");
  });

  it("shows a disabled account as suspended", () => {
    expect(deriveMemberStatus({ ...base, accountStatus: "DISABLED" })).toBe("SUSPENDED");
  });

  it("shows an account that never set a password or signed in as invited", () => {
    expect(deriveMemberStatus({ ...base, hasPassword: false, lastLoginAt: null })).toBe("INVITED");
  });

  it("shows an active account as active once it has a password or a sign-in", () => {
    expect(deriveMemberStatus({ ...base, lastLoginAt: null })).toBe("ACTIVE");
    expect(deriveMemberStatus({ ...base, hasPassword: false })).toBe("ACTIVE");
  });
});
