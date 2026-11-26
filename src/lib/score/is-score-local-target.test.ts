import { describe, expect, it } from "vitest";
import { isScoreLocalTarget } from "./is-score-local-target";

describe("isScoreLocalTarget", () => {
  it("allows only the loopback literals on Score's port", () => {
    expect(isScoreLocalTarget("127.0.0.1", 8740, {})).toBe(true);
    expect(isScoreLocalTarget("localhost", 8740, {})).toBe(true);
    expect(isScoreLocalTarget("::1", 8740, {})).toBe(true);
    expect(isScoreLocalTarget("127.0.0.1", 3100, {})).toBe(false);
    expect(isScoreLocalTarget("127.0.0.1", 5432, {})).toBe(false);
  });

  it("refuses any other name, even one that may resolve to loopback", () => {
    expect(isScoreLocalTarget("score.example.test", 8740, {})).toBe(false);
    expect(isScoreLocalTarget("127.0.0.2", 8740, {})).toBe(false);
  });

  it("adds the ports in SCORE_LOCAL_PORTS and ignores junk", () => {
    expect(isScoreLocalTarget("localhost", 9000, { SCORE_LOCAL_PORTS: "9000, 9001" })).toBe(true);
    expect(isScoreLocalTarget("localhost", 9002, { SCORE_LOCAL_PORTS: "9000, 9001" })).toBe(false);
    expect(isScoreLocalTarget("localhost", 9000, { SCORE_LOCAL_PORTS: "abc,-1,70000" })).toBe(false);
  });
});
