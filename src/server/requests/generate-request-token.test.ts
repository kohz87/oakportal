import { describe, expect, it } from "vitest";
import { generateRequestToken } from "./generate-request-token";

describe("generateRequestToken", () => {
  it("returns 43 URL-safe characters", () => {
    expect(generateRequestToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("returns a different token each time", () => {
    expect(generateRequestToken()).not.toBe(generateRequestToken());
  });
});
