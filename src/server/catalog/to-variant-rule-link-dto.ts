import type { ServiceVariantDeadlineRule } from "@/generated/prisma/client";

export type VariantRuleLinkDto = {
  id: string;
  serviceVariantId: string;
  ruleId: string;
  ruleCode: string | null;
  ruleName: string | null;
  enabledByDefault: boolean;
  parameterDefaults: Record<string, unknown>;
  scheduleDefaults: unknown[];
  displayOrder: number;
};

export function toVariantRuleLinkDto(
  link: ServiceVariantDeadlineRule,
  rule?: { code: string; name: string },
): VariantRuleLinkDto {
  return {
    id: link.id,
    serviceVariantId: link.serviceVariantId,
    ruleId: link.ruleId,
    ruleCode: rule?.code ?? null,
    ruleName: rule?.name ?? null,
    enabledByDefault: link.enabledByDefault,
    parameterDefaults: link.parameterDefaults as Record<string, unknown>,
    scheduleDefaults: link.scheduleDefaults as unknown[],
    displayOrder: link.displayOrder,
  };
}
