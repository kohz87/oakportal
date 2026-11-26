import type { Prisma } from "@/generated/prisma/client";
import { hashJson } from "./hash-json";
import type { CatalogEntry } from "./load-rule-catalog";
import { resolveParameterValues } from "./resolve-parameter-values";

export type ClientRuleRowDraft = {
  ruleId: string;
  enabled: boolean;
  parameterValues: Prisma.InputJsonObject;
  parameterProvenance: Prisma.InputJsonObject;
  scheduleEntries: Prisma.InputJsonArray;
  lastEvaluatedVersionId: string | null;
  applicabilityState: "APPLICABLE" | "MISSING_INPUT";
  applicabilityReason: string | null;
  configHash: string | null;
};

export type VariantRuleLink = {
  ruleId: string;
  enabledByDefault: boolean;
  parameterDefaults: unknown;
  scheduleDefaults: unknown;
};

// Builds one ClientServiceDeadlineRule row from a variant link, the rule's current version and the entered values.
// A rule with no published version, or a required value missing, is MISSING_INPUT.
export function buildClientRuleRow(
  link: VariantRuleLink,
  entry: CatalogEntry | undefined,
  explicit: Record<string, unknown>,
): ClientRuleRowDraft {
  const version = entry?.version ?? null;
  if (!version) {
    return {
      ruleId: link.ruleId,
      enabled: link.enabledByDefault,
      parameterValues: {},
      parameterProvenance: {},
      scheduleEntries: [],
      lastEvaluatedVersionId: null,
      applicabilityState: "MISSING_INPUT",
      applicabilityReason: "No published version for this rule.",
      configHash: null,
    };
  }
  const resolved = resolveParameterValues(version.parameterDefinitions, link.parameterDefaults, explicit);
  return {
    ruleId: link.ruleId,
    enabled: link.enabledByDefault,
    parameterValues: resolved.values as Prisma.InputJsonObject,
    parameterProvenance: resolved.provenance as Prisma.InputJsonObject,
    scheduleEntries: Array.isArray(link.scheduleDefaults) ? (link.scheduleDefaults as Prisma.InputJsonArray) : [],
    lastEvaluatedVersionId: version.id,
    applicabilityState: resolved.missing.length > 0 ? "MISSING_INPUT" : "APPLICABLE",
    applicabilityReason: resolved.missing.length > 0 ? "Missing: " + resolved.missing.join(", ") : null,
    configHash: hashJson({ versionId: version.id, values: resolved.values }),
  };
}
