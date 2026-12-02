import { describe, expect, it } from "vitest";
import { previewRuleSchema } from "./schemas";

function messages(sample: object): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of previewRuleSchema.safeParse({ ruleId: "r", sample }).error?.issues ?? []) (out[issue.path.join(".")] ??= []).push(issue.message);
  return out;
}

describe("previewRuleSchema sample dates", () => {
  it("names a blank date and shows a real example for a made-up one, so the date engine never sees them", () => {
    expect(messages({ periodStart: "", periodEnd: "2026-13-45" })).toEqual({
      "sample.periodStart": ["Enter the period start."],
      "sample.periodEnd": ["Enter a real date, like 15 Mar 2027."],
    });
  });
});
