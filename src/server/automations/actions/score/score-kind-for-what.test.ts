import { describe, expect, it } from "vitest";
import { SCORE_TRIGGER_KINDS } from "@/lib/score/trigger-kinds";
import { resourceForKind } from "@/server/score/resource-for-kind";
import { handToScorePermissions } from "./hand-to-score-permissions";
import { handToScoreConfigSchema } from "./hand-to-score-config-schema";
import { scoreKindForWhat } from "./score-kind-for-what";

// Each "What to hand to Score" choice sends to its own Score kind, and reads the one permission that kind needs.
describe("what to hand to Score", () => {
  it.each([
    ["company", "HAND_COMPANY", "companies"],
    ["intake_item", "INTAKE_ITEM", "intake"],
    ["finalised_vault_copy", "VAULT_DOCUMENT", "vault"],
    ["task_from_step:1", "PIPELINE_STEP", "tasks"],
    ["task_from_step:12", "PIPELINE_STEP", "tasks"],
  ])("%s sends %s and reads %s", (what, kind, resource) => {
    expect(scoreKindForWhat(what)).toBe(kind);
    expect(SCORE_TRIGGER_KINDS).toContain(kind);
    expect(handToScorePermissions({ what })).toEqual([{ resource, action: "read" }]);
    expect(resourceForKind(kind as (typeof SCORE_TRIGGER_KINDS)[number])).toBe(resource);
  });

  it.each(["", "company ", "task_from_step:0", "task_from_step:", "task_from_step:x", "vault", "ask_score"])("refuses %j", (what) => {
    expect(scoreKindForWhat(what)).toBeNull();
    expect(handToScoreConfigSchema.safeParse({ what, instruction: "ZZ UX TEST check it" }).success).toBe(false);
  });

  it("accepts each choice in the settings schema, and needs an instruction", () => {
    for (const what of ["company", "intake_item", "finalised_vault_copy", "task_from_step:3"]) {
      expect(handToScoreConfigSchema.safeParse({ what, instruction: "ZZ UX TEST check it" }).success).toBe(true);
    }
    expect(handToScoreConfigSchema.safeParse({ what: "company", instruction: "   " }).success).toBe(false);
    expect(handToScoreConfigSchema.safeParse({ what: "company", instruction: "x".repeat(479) }).success).toBe(false);
  });
});
