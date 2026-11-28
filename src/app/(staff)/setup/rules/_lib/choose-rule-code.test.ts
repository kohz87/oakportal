import { describe, expect, it } from "vitest";
import { chooseRuleCode } from "./choose-rule-code";

const presets = new Set(["SG_ECI", "SG_FORM_C", "SG_ANNUAL_RETURN", "SG_AGM_DUE"]);
const none = new Set<string>();

describe("chooseRuleCode", () => {
  it("never derives a preset's code from a name", () => {
    expect(chooseRuleCode({ typed: "", derived: "SG_ECI", existing: none, presets })).toEqual({ code: "SG_ECI_2" });
    expect(chooseRuleCode({ typed: "", derived: "SG_FORM_C", existing: new Set(["SG_FORM_C_2"]), presets })).toEqual({ code: "SG_FORM_C_3" });
  });

  it("adds a suffix to a derived code that is already used, within the length limit", () => {
    expect(chooseRuleCode({ typed: "", derived: "SG_PAYROLL_HARBOURLINE", existing: new Set(["SG_PAYROLL_HARBOURLINE"]), presets })).toEqual({ code: "SG_PAYROLL_HARBOURLINE_2" });
    const long = "SG_" + "X".repeat(97);
    const picked = chooseRuleCode({ typed: "", derived: long, existing: new Set([long]), presets });
    expect("code" in picked && picked.code.length).toBe(100);
  });

  it("keeps a free derived code as it is", () => {
    expect(chooseRuleCode({ typed: "", derived: "SG_KOPI_LANE_LEVY", existing: none, presets })).toEqual({ code: "SG_KOPI_LANE_LEVY" });
  });

  it("refuses a typed code that is a preset's or already used", () => {
    expect(chooseRuleCode({ typed: "sg_eci", derived: "", existing: none, presets })).toHaveProperty("conflict");
    expect(chooseRuleCode({ typed: "MY_RULE", derived: "", existing: new Set(["MY_RULE"]), presets })).toHaveProperty("conflict");
    expect(chooseRuleCode({ typed: "MY_RULE", derived: "", existing: none, presets })).toEqual({ code: "MY_RULE" });
  });
});
