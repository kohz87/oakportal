import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { isAiNeedsDefault } from "./is-ai-needs-default";

describe("isAiNeedsDefault", () => {
  it("is true only for the needs-a-default error", () => {
    expect(isAiNeedsDefault(new AppError("x", "AI_NEEDS_DEFAULT", 422))).toBe(true);
    expect(isAiNeedsDefault(new AppError("x", "AI_NOT_SET_UP", 422))).toBe(false);
    expect(isAiNeedsDefault(new Error("AI_NEEDS_DEFAULT"))).toBe(false);
  });
});
