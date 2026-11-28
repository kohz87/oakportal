import { describe, expect, it } from "vitest";
import { readNewRuleValues } from "./read-new-rule-values";

describe("readNewRuleValues", () => {
  it("reads the form and falls back to defaults for unknown choices", () => {
    const data = new FormData();
    data.set("code", "SG_SAMPLE");
    data.set("name", "Sample");
    data.set("recurrenceKind", "NOT_A_KIND");
    data.set("expressionKind", "ADD_MONTHS_MONTH_END");
    data.set("sourceField", "accountsDueDate");
    data.set("amount", "6");
    const values = readNewRuleValues(data);
    expect(values.code).toBe("SG_SAMPLE");
    expect(values.recurrence).toEqual({ kind: "ANNUALLY", interval: "1" });
    expect(values.milestoneType).toBe("STATUTORY");
    expect(values.simple).toMatchObject({ kind: "ADD_MONTHS_MONTH_END", source: "accountsDueDate", amount: "6" });
  });

  it("makes the rule code and milestone key from the names when they are left blank", () => {
    const data = new FormData();
    data.set("name", "Annual return");
    data.set("milestoneName", "First reminder");
    const values = readNewRuleValues(data);
    expect(values.code).toBe("SG_ANNUAL_RETURN");
    expect(values.milestoneKey).toBe("first-reminder");
  });
});
