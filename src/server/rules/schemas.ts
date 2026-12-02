import { z } from "zod";
import { dayKeyOf } from "@/lib/validation/day-key-of";
import { milestoneExpressionSchema } from "@/lib/deadlines/date-expression-schema";
import { recurrenceSchema } from "@/lib/deadlines/recurrence-schema";
import { DEADLINE_RULE_PRESET_CODES } from "@/lib/deadlines/presets/deadline-rule-presets";

// Rule codes are stable identifiers such as SG_ECI. Keys name parameters and milestones inside a version.
const RULE_CODE = /^[A-Z][A-Z0-9_]{1,99}$/;
const REFERENCE_KEY = /^[A-Za-z][A-Za-z0-9-]{0,63}$/;
const MILESTONE_KEY = /^[a-z][a-z0-9-]{0,63}$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const dateOnly = z.string().regex(DATE_ONLY, "Use a date in YYYY-MM-DD form");

export const ruleParameterSchema = z.strictObject({
  key: z.string().regex(REFERENCE_KEY),
  label: z.string().trim().min(1).max(200),
  type: z.enum(["STRING", "INTEGER", "DECIMAL", "BOOLEAN", "DATE", "ENUM"]),
  required: z.boolean().default(false),
  description: z.string().trim().max(500).nullable().default(null),
  options: z.array(z.string().trim().min(1).max(100)).max(50).optional(),
});

export const ruleMilestoneSchema = z.strictObject({
  key: z.string().regex(MILESTONE_KEY),
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).nullable().default(null),
  type: z.enum(["STATUTORY", "CLIENT", "INTERNAL"]),
  // The engine evaluates cycle-level milestones only; schedule-entry generation needs schedule entries.
  generationMode: z.literal("ONCE_PER_CYCLE"),
  expression: milestoneExpressionSchema,
  businessDayAdjustment: z.enum(["NONE", "PREVIOUS", "NEXT"]).default("NONE"),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

// The whole rule definition as one draft. Applicability must be unconditional until the engine can receive company facts.
export const ruleDefinitionSchema = z
  .strictObject({
    code: z.string().regex(RULE_CODE),
    name: z.string().trim().min(1).max(200),
    description: z.string().trim().max(1000).nullable().default(null),
    recurrence: recurrenceSchema,
    applicability: z
      .union([
        z.strictObject({}),
        z.strictObject({ schemaVersion: z.literal(1), kind: z.literal("ALL"), conditions: z.tuple([]) }),
      ])
      .default({}),
    parameters: z.array(ruleParameterSchema).max(50).default([]),
    milestones: z.array(ruleMilestoneSchema).min(1).max(100),
  })
  .superRefine((definition, ctx) => {
    const keys = new Set<string>();
    definition.milestones.forEach((milestone, index) => {
      if (keys.has(milestone.key)) {
        ctx.addIssue({ code: "custom", path: ["milestones", index, "key"], message: "Milestone keys must be unique" });
      }
      keys.add(milestone.key);
    });
  });

export type RuleDefinitionInput = z.input<typeof ruleDefinitionSchema>;
export type RuleDefinition = z.output<typeof ruleDefinitionSchema>;

export const ruleIdSchema = z.object({ ruleId: z.string().min(1).max(64) });

export const listRulesSchema = z.object({ includeArchived: z.boolean().default(false) });

export const createDraftSchema = ruleIdSchema;

export const updateDraftSchema = z.object({
  ruleId: z.string().min(1).max(64),
  expectedDraftRevision: z.number().int().min(1),
  definition: ruleDefinitionSchema,
});

export const publishRuleSchema = z.object({
  ruleId: z.string().min(1).max(64),
  expectedDraftRevision: z.number().int().min(1),
});

export const previewRuleSchema = z.object({
  ruleId: z.string().min(1).max(64),
  versionId: z.string().min(1).max(64).optional(),
  sample: z.object({
    periodStart: dayKeyOf("period start"),
    periodEnd: dayKeyOf("period end"),
    financialYearEnd: z.object({ day: z.number().int().min(1).max(31), month: z.number().int().min(1).max(12) }).nullable().default(null),
    incorporationDate: dayKeyOf("incorporation date").nullable().default(null),
    parameterValues: z.record(z.string(), z.unknown()).default({}),
    holidays: z.array(dateOnly).max(400).default([]),
  }),
});

export const stagePresetSchema = z.object({ presetCode: z.enum(DEADLINE_RULE_PRESET_CODES) });
