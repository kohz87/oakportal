import { describe, expect, it } from "vitest";
import { parseBearerToken } from "./parse-bearer-token";

describe("parseBearerToken", () => {
  it("returns the token from a Bearer header", () => {
    expect(parseBearerToken("Bearer oak_abc123")).toBe("oak_abc123");
    expect(parseBearerToken("bearer oak_abc123")).toBe("oak_abc123");
  });

  it("refuses a missing header, another scheme, or a token without the agent prefix", () => {
    expect(parseBearerToken(null)).toBeNull();
    expect(parseBearerToken("")).toBeNull();
    expect(parseBearerToken("Basic oak_abc123")).toBeNull();
    expect(parseBearerToken("Bearer abc123")).toBeNull();
    expect(parseBearerToken("Bearer oak_abc 123")).toBeNull();
  });
});
