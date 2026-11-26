import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { buildRequestLink } from "./build-request-link";

describe("buildRequestLink", () => {
  it("joins APP_URL, /r/ and the token, without a doubled slash", () => {
    expect(buildRequestLink("https://portal.example.test/", "abc")).toBe("https://portal.example.test/r/abc");
  });

  it("encodes the token", () => {
    expect(buildRequestLink("https://portal.example.test", "a b/c")).toBe("https://portal.example.test/r/a%20b%2Fc");
  });

  it("refuses to build a link when APP_URL is not set", () => {
    expect(() => buildRequestLink(undefined, "abc")).toThrow(ValidationError);
    expect(() => buildRequestLink("  ", "abc")).toThrow(ValidationError);
  });
});
