import { describe, expect, it } from "vitest";
import { signingAccess } from "./signing-access";

describe("signingAccess", () => {
  it.each([null, undefined, "oakportal", ["oakportal"], { unrelated: true }, 12])("gives no flags for %s", (metadata) => {
    expect(signingAccess(metadata)).toEqual({});
  });

  it("reads the Oakportal access and each saved-picture flag", () => {
    expect(signingAccess({ access: "oakportal" })).toEqual({ portal: true });
    expect(signingAccess({ savedSignature: true })).toEqual({ savedSignature: true });
    expect(signingAccess({ savedInitials: true })).toEqual({ savedInitials: true });
  });

  it("reads which user signed in, only with the Oakportal access and only as a non-empty string", () => {
    expect(signingAccess({ access: "oakportal", portalUserId: "u1" })).toEqual({ portal: true, portalUserId: "u1" });
    expect(signingAccess({ portalUserId: "u1" })).toEqual({});
    expect(signingAccess({ access: "oakportal", portalUserId: "" })).toEqual({ portal: true });
    expect(signingAccess({ access: "oakportal", portalUserId: 5 })).toEqual({ portal: true });
  });

  it("refuses a flag that is not the boolean true", () => {
    expect(signingAccess({ access: "email", savedSignature: "true" })).toEqual({});
  });
});
