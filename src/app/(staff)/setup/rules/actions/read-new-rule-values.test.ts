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
});
