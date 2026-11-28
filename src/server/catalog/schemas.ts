import { z } from "zod";
import { DEFAULT_FAMILY_COLOUR } from "./default-display-colour";

const id = z.string().min(1);

const code = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z][A-Za-z0-9_-]*$/, "Code must start with a letter and contain only letters, numbers, underscores or hyphens")
  .transform((value) => value.toUpperCase());

const name = z.string().trim().min(1).max(200);
const description = z.string().trim().max(5000).nullable().optional();
const colour = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Choose a six-digit hex colour")
  .transform((value) => value.toUpperCase());
const cadence = z.enum(["MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY", "ONE_TIME", "AD_HOC", "CUSTOM"]);
const customLabel = z.string().trim().max(100).nullable().optional();
const monitoring = z
  .array(z.enum(["CORPORATE_TAX", "CORPORATE_SECRETARIAL", "NOMINEE_DIRECTOR"]))
  .max(3)
  .transform((profiles) => [...new Set(profiles)]);

export const listCatalogSchema = z.object({ includeArchived: z.boolean().optional() });

export const createServiceFamilySchema = z.object({
  code,
  name,
  description,
  displayColor: colour.default(DEFAULT_FAMILY_COLOUR),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const updateServiceFamilySchema = z.object({
  familyId: id,
  code: code.optional(),
  name: name.optional(),
  description,
  displayColor: colour.optional(),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const archiveServiceFamilySchema = z.object({ familyId: id, reason: z.string().trim().max(500).optional() });

export const createServiceVariantSchema = z
  .object({
    familyId: id,
    code,
    name,
    description,
    serviceCadence: cadence,
    customCadenceLabel: customLabel,
    displayOrder: z.number().int().min(0).default(0),
    monitoringProfiles: monitoring.default([]),
    sowPartialId: id.nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.serviceCadence === "CUSTOM" && !value.customCadenceLabel) {
      ctx.addIssue({ code: "custom", path: ["customCadenceLabel"], message: "Custom cadence label is required" });
    }
  });

export const updateServiceVariantSchema = z.object({
  variantId: id,
  familyId: id.optional(),
  code: code.optional(),
  name: name.optional(),
  description,
  serviceCadence: cadence.optional(),
  customCadenceLabel: customLabel,
  displayOrder: z.number().int().min(0).optional(),
  monitoringProfiles: monitoring.optional(),
  sowPartialId: id.nullable().optional(),
});

export const archiveServiceVariantSchema = z.object({ variantId: id, reason: z.string().trim().max(500).optional() });

export const attachVariantRuleSchema = z.object({
  variantId: id,
  ruleId: id,
  enabledByDefault: z.boolean().default(true),
  parameterDefaults: z.record(z.string(), z.unknown()).default({}),
  scheduleDefaults: z.array(z.unknown()).default([]),
  displayOrder: z.number().int().min(0).default(0),
});

export const detachVariantRuleSchema = z.object({ variantId: id, ruleId: id });
