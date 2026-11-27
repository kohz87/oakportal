import { describe, expect, it } from "vitest";
import { buildSnippet } from "./build-snippet";

describe("buildSnippet", () => {
  it("cuts around the match and marks both cut ends", () => {
    const text = "a".repeat(200) + " Harbourline Logistics lease " + "b".repeat(200);
    const out = buildSnippet(text, "harbourline", 10);
    expect(out.startsWith("…")).toBe(true);
    expect(out.endsWith("…")).toBe(true);
    expect(out).toContain("Harbourline");
  });
  it("returns the start of the text when the term is not found", () => {
    expect(buildSnippet("short text", "zzz")).toBe("short text");
  });
});
