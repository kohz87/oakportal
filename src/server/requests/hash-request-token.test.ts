import { describe, expect, it } from "vitest";
import { hashRequestToken } from "./hash-request-token";

describe("hashRequestToken", () => {
  it("returns a stable 64-character hex digest that does not contain the token", () => {
    const hash = hashRequestToken("example-token-value");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashRequestToken("example-token-value")).toBe(hash);
    expect(hash).not.toContain("example-token-value");
  });

  it("gives different digests for different tokens", () => {
    expect(hashRequestToken("token-a")).not.toBe(hashRequestToken("token-b"));
  });
});
