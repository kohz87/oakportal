
import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { DEADLINE_RULE_PRESETS } from "@/lib/deadlines/presets/deadline-rule-presets";
import { createRule } from "@/server/rules/create-rule";
import { createDraftVersion } from "@/server/rules/create-draft-version";
import { getRule } from "@/server/rules/get-rule";
import { listRules } from "@/server/rules/list-rules";
import { previewRuleDates } from "@/server/rules/preview-rule-dates";
import { publishRuleVersion } from "@/server/rules/publish-rule-version";
import { stageRulePreset } from "@/server/rules/stage-rule-preset";
import { updateDraftVersion } from "@/server/rules/update-draft-version";
import { toRuleDefinitionInput } from "@/server/rules/to-rule-definition-input";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const FULL: [string, PermissionAction][] = [
  ["rules", "READ"],
  ["rules", "CREATE"],
  ["rules", "UPDATE"],
  ["rules", "APPROVE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = FULL) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

const ECI = toRuleDefinitionInput(DEADLINE_RULE_PRESETS.SG_ECI.definition);

// Agent calls return a proposal instead of a rule view; this narrows a write result to the view.
function asView<T extends object>(result: T): Extract<T, { rule: unknown }> {
  if (!("rule" in result)) throw new Error("Expected a rule view, got a proposal");
  return result as Extract<T, { rule: unknown }>;
}

describe("deadline rules: versions and publishing", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("creates a rule with a draft, and refuses a second rule with the same code", async () => {
    const { ctx } = await tenant("rules-create");
    const view = asView(await createRule(ctx, ECI));
    expect(view.draft?.state).toBe("DRAFT");
    expect(view.draft?.draftRevision).toBe(1);
    expect(view.current).toBeNull();
    await expect(createRule(ctx, ECI)).rejects.toBeInstanceOf(ConflictError);
  });

  it("publishes the draft as version 1 and makes it the current version", async () => {
    const { ctx } = await tenant("rules-publish");
    const created = asView(await createRule(ctx, ECI));
    const published = asView(await publishRuleVersion(ctx, { ruleId: created.rule.id, expectedDraftRevision: 1 }));
    expect(published.current?.version).toBe(1);
    expect(published.current?.state).toBe("PUBLISHED");
    expect(published.draft).toBeNull();
  });

  it("opens one draft from the current version and refuses a second", async () => {
    const { ctx } = await tenant("rules-draft");
    const created = asView(await createRule(ctx, ECI));
    await publishRuleVersion(ctx, { ruleId: created.rule.id, expectedDraftRevision: 1 });
    const withDraft = asView(await createDraftVersion(ctx, { ruleId: created.rule.id }));
    expect(withDraft.draft?.milestones).toHaveLength(1);
    await expect(createDraftVersion(ctx, { ruleId: created.rule.id })).rejects.toBeInstanceOf(ConflictError);
  });

  it("guards draft edits and publishing with the expected draft revision", async () => {
    const { ctx } = await tenant("rules-cas");
    const created = asView(await createRule(ctx, ECI));
    const ruleId = created.rule.id;
    await publishRuleVersion(ctx, { ruleId, expectedDraftRevision: 1 });
    await createDraftVersion(ctx, { ruleId });
    const edited = asView(await updateDraftVersion(ctx, { ruleId, expectedDraftRevision: 1, definition: { ...ECI, name: "ECI (revised)" } }));
    expect(edited.draft?.draftRevision).toBe(2);
    await expect(updateDraftVersion(ctx, { ruleId, expectedDraftRevision: 1, definition: ECI })).rejects.toBeInstanceOf(ConflictError);
    await expect(publishRuleVersion(ctx, { ruleId, expectedDraftRevision: 1 })).rejects.toBeInstanceOf(ConflictError);
    const second = asView(await publishRuleVersion(ctx, { ruleId, expectedDraftRevision: 2 }));
    expect(second.current?.version).toBe(2);
    expect(second.current?.parameters).toEqual([]);
    const history = await db.deadlineRuleVersion.findMany({ where: { ruleId, state: "PUBLISHED" } });
    expect(history.map((v) => v.version).sort()).toEqual([1, 2]);
  });

  it("refuses an invalid definition before anything is written", async () => {
    const { ctx } = await tenant("rules-invalid");
    await expect(createRule(ctx, { ...ECI, milestones: [] })).rejects.toBeInstanceOf(ValidationError);
    await expect(createRule(ctx, { ...ECI, applicability: { schemaVersion: 1, kind: "ALL", conditions: [{ kind: "FIELD_TRUE", field: "isGstRegistered" }] } })).rejects.toBeInstanceOf(ValidationError);
  });

  it("previews the engine dates for the current version and lists the rule", async () => {
    const { ctx } = await tenant("rules-preview");
    const created = asView(await createRule(ctx, ECI));
    const ruleId = created.rule.id;
    await publishRuleVersion(ctx, { ruleId, expectedDraftRevision: 1 });
    const preview = await previewRuleDates(ctx, {
      ruleId,
      sample: { periodStart: "2025-10-01", periodEnd: "2026-09-30", financialYearEnd: null, incorporationDate: null },
    });
    const due = preview.occurrences[0].dueDate;
    expect(new Date(due.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10)).toBe("2026-12-31");
    const rules = await listRules(ctx);
    expect(rules.map((r) => [r.code, r.currentVersion])).toEqual([["SG_ECI", 1]]);
  });

  it("stages a preset as a draft and applies it without publishing", async () => {
    const { ctx } = await tenant("rules-preset");
    const staged = asView(await stageRulePreset(ctx, { presetCode: "SG_FORM_C" }));
    expect(staged.draft?.state).toBe("DRAFT");
    const fetched = await getRule(ctx, { ruleId: staged.rule.id });
    expect(fetched.current).toBeNull();
  });

  it("lists the milestones of the open draft until the rule is published, then the published ones", async () => {
    const { ctx } = await tenant("rules-list-milestones");
    const staged = asView(await stageRulePreset(ctx, { presetCode: "SG_FORM_C" }));
    const before = (await listRules(ctx)).find((rule) => rule.id === staged.rule.id);
    expect(before?.milestones.length).toBeGreaterThan(0);
    await publishRuleVersion(ctx, { ruleId: staged.rule.id, expectedDraftRevision: 1 });
    await createDraftVersion(ctx, { ruleId: staged.rule.id });
    // Change a date in the new draft: the list must still show the published date, not the draft's.
    const formC = toRuleDefinitionInput(DEADLINE_RULE_PRESETS.SG_FORM_C.definition);
    const changed = formC.milestones.map((milestone, index) =>
      index === 0 ? { ...milestone, expression: { kind: "FIXED_DATE_IN_ASSESSMENT_YEAR" as const, month: 12, day: 15 } } : milestone,
    );
    await updateDraftVersion(ctx, { ruleId: staged.rule.id, expectedDraftRevision: 1, definition: { ...formC, milestones: changed } });
    const after = (await listRules(ctx)).find((rule) => rule.id === staged.rule.id);
    expect(after?.milestones.map((milestone) => milestone.dateExpression)).toEqual(before?.milestones.map((milestone) => milestone.dateExpression));
    expect(after?.milestones.map((milestone) => milestone.milestoneKey)).toEqual(before?.milestones.map((milestone) => milestone.milestoneKey));
  });

  it("turns an agent write into a proposal and leaves the rule untouched", async () => {
    const { ws, ctx } = await tenant("rules-agent");
    const agentCtx = { ...ctx, actor: "agent" as const, actorName: "Score" };
    const proposal = await createRule(agentCtx, ECI);
    expect(proposal).toMatchObject({ kind: "proposed", proposalId: expect.any(String) });
    const rules = await db.deadlineRule.findMany({ where: { workspaceId: ws.id } });
    expect(rules).toHaveLength(0);
  });

  it("refuses to publish without the approve permission", async () => {
    const { ws, ctx } = await tenant("rules-noapprove", [["rules", "READ"], ["rules", "CREATE"], ["rules", "UPDATE"]]);
    const created = asView(await createRule(ctx, ECI));
    expect(ws.id).toBeDefined();
    await expect(publishRuleVersion(ctx, { ruleId: created.rule.id, expectedDraftRevision: 1 })).rejects.toBeInstanceOf(PermissionError);
  });
});
