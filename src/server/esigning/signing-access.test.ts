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

  it("refuses a flag that is not the boolean true", () => {
    expect(signingAccess({ access: "email", savedSignature: "true" })).toEqual({});
  });
});
