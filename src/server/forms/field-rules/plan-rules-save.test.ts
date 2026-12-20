import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { planRulesSave } from "./plan-rules-save";

const field = (extra: Record<string, unknown> = {}) => ({ key: "q", type: "SHORT_TEXT" as const, inputType: null, validation: null, ...extra });

describe("planRulesSave", () => {
  it("changes only the patched keys and keeps every other stored key", () => {
    const stored = { minLength: 3, tooltipEnabled: true, minFormula: "a+b" };
    const plan = planRulesSave(field({ validation: stored }), { rules: { maxLength: 9 } }, []);
    expect(plan.validation).toEqual({ minLength: 3, tooltipEnabled: true, minFormula: "a+b", maxLength: 9 });
  });
  it("leaves the validation alone when the save has no rules, and stores null when every key is cleared", () => {
    expect(planRulesSave(field({ validation: { a: 1 } }), {}, []).validation).toBeUndefined();
    expect(planRulesSave(field({ validation: { minLength: 3 } }), { rules: { minLength: null } }, []).validation).toBeNull();
  });
  it("refuses a conflict the patch brings, and one it touches, but not an imported one it leaves", () => {
    expect(() => planRulesSave(field(), { rules: { minLength: 9, maxLength: 4 } }, [])).toThrow(ValidationError);
    const imported = field({ validation: { minLength: 10, maxLength: 4 } });
    expect(() => planRulesSave(imported, { rules: { startsWith: "Z" } }, [])).not.toThrow();
    expect(() => planRulesSave(imported, { rules: { maxLength: 3 } }, [])).toThrow(ValidationError);
  });
  it("only changes the answer type of a short text question of a plain type", () => {
    expect(planRulesSave(field({ inputType: "email" }), { inputType: "number" }, []).inputType).toBe("number");
    expect(() => planRulesSave(field({ type: "LONG_TEXT" }), { inputType: "email" }, [])).toThrow(ValidationError);
    expect(() => planRulesSave(field({ inputType: "position_list" }), { inputType: "text" }, [])).toThrow(ValidationError);
  });
});
