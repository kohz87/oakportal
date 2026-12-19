import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { isAiNotSetUp } from "./is-ai-not-set-up";

describe("isAiNotSetUp", () => {
  it("is true for no connector set up", () => {
    expect(isAiNotSetUp(new AppError("ZZ UX TEST message", "AI_NOT_SET_UP", 422))).toBe(true);
  });

  it("is true for several enabled connectors with none default", () => {
    expect(isAiNotSetUp(new AppError("ZZ UX TEST message", "AI_NEEDS_DEFAULT", 422))).toBe(true);
  });

  it("is false for an AppError with another code", () => {
    expect(isAiNotSetUp(new AppError("ZZ UX TEST message", "AI_INVALID", 422))).toBe(false);
  });

  it("is false for a plain Error and for a string", () => {
    expect(isAiNotSetUp(new Error("AI_NOT_SET_UP"))).toBe(false);
    expect(isAiNotSetUp("AI_NOT_SET_UP")).toBe(false);
  });
});
