import { describe, expect, it } from "vitest";
import { DEADLINE_RULE_PRESETS } from "@/lib/deadlines/presets/deadline-rule-presets";
import { ruleDefinitionSchema } from "@/server/rules/schemas";
import { buildDraftDefinition } from "./build-draft-definition";
import { buildNewRuleDefinition } from "./build-new-rule-definition";
import { milestoneDraftFromStored } from "./milestone-draft-from-stored";
import { recurrenceDraftOf } from "./recurrence-draft-of";
import { DEFAULT_SIMPLE_EXPRESSION } from "./simple-expression-draft";

// A reviewed preset, read back through the draft editor, must still be a definition the server accepts.
describe("draft editor round trip", () => {
  for (const preset of Object.values(DEADLINE_RULE_PRESETS)) {
    it(preset.code + " passes the server schema after the editor builds it", () => {
      const def = preset.definition;
      const built = buildDraftDefinition({
        code: def.code,
        name: def.name,
        description: def.description ?? "",
        recurrence: recurrenceDraftOf(def.recurrence),
        applicability: def.applicability,
        parameters: [],
        milestones: def.milestones.map((milestone) =>
          milestoneDraftFromStored({
            milestoneKey: milestone.key,
            name: milestone.name,
            description: milestone.description,
            type: milestone.type,
            businessDayAdjustment: milestone.businessDayAdjustment,
            isActive: milestone.isActive,
            dateExpression: milestone.expression,
          }),
        ),
      });
      expect(built.localErrors).toEqual({});
      const parsed = ruleDefinitionSchema.safeParse(built.definition);
      expect(parsed.success, parsed.success ? "" : JSON.stringify(parsed.error.issues)).toBe(true);
    });
  }

  it("a rule built from scratch passes the server schema", () => {
    const definition = buildNewRuleDefinition({
      code: "SG_SAMPLE_RULE",
      name: "Sample rule",
      description: "",
      recurrence: { kind: "ANNUALLY", interval: "1" },
      milestoneKey: "due",
      milestoneName: "Due",
      milestoneType: "STATUTORY",
      simple: { ...DEFAULT_SIMPLE_EXPRESSION, kind: "ADD_MONTHS_MONTH_END", source: "financialYearEnd", amount: "6" },
    });
    expect(ruleDefinitionSchema.safeParse(definition).success).toBe(true);
  });
});
