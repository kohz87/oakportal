import { describe, expect, it } from "vitest";
import { newMilestoneDraft } from "./new-milestone-draft";
import { switchExpressionMode } from "./switch-expression-mode";

describe("switchExpressionMode", () => {
  it("writes the simple rule as JSON", () => {
    const next = switchExpressionMode(newMilestoneDraft(), "json");
    expect(next.mode).toBe("json");
    expect(JSON.parse(next.json)).toEqual({ kind: "DAY_OF_MONTH", day: 1 });
  });
  it("reads a JSON rule back into the simple fields when it fits", () => {
    const draft = { ...newMilestoneDraft(), mode: "json" as const, json: JSON.stringify({ kind: "DAY_OF_MONTH", day: 9 }) };
    expect(switchExpressionMode(draft, "simple").simple.day).toBe("9");
  });
  it("keeps the simple fields when the JSON cannot be shown that way", () => {
    const base = newMilestoneDraft();
    const draft = { ...base, mode: "json" as const, json: "{\"kind\":\"COALESCE\",\"candidates\":[]}" };
    expect(switchExpressionMode(draft, "simple").simple).toEqual(base.simple);
  });
});
