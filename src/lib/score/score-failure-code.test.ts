import { describe, expect, it } from "vitest";
import { scoreFailureCode } from "./score-failure-code";

describe("scoreFailureCode", () => {
  it("keeps a known code from Score", () => {
    expect(scoreFailureCode(429, { error: { code: "trigger_busy" } })).toBe("trigger_busy");
    expect(scoreFailureCode(400, { error: "unauthorized" })).toBe("unauthorized");
  });

  it("drops free text and uses the status instead", () => {
    expect(scoreFailureCode(401, { error: { code: "Bad <b>secret</b> for Kopi Lane" } })).toBe("unauthorized");
    expect(scoreFailureCode(500, { error: "internal stack trace" })).toBe("unexpected");
  });
});
