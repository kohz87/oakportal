import { dateText } from "@/lib/labels/date-text";
import { codeLabel } from "@/lib/labels/code-label";
import { fillSanitisedHtmlTokens } from "@/lib/templates/fill-sanitised-html-tokens";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { findWordNotice } from "@/lib/templates/word-section/find-word-notice";
import type { ServiceCadence } from "@/generated/prisma/client";

type ServiceItem = {
  familyNameSnapshot: string;
  variantNameSnapshot: string;
  serviceCadence: ServiceCadence;
  customCadenceLabel: string | null;
  startDate: Date;
  endDate: Date | null;
  fieldValues: unknown;
};

// The scope-of-work wording of one service (loadScopeWordings) with its own values filled in ({{service.variantName}}, {{service.startDate}},
// {{service.fields.<name>}} and so on), as safe HTML. A value that is missing stays visible as its {{name}}. The last check that no notice Oakcloud left for a Word file prints.
export function agreementServiceHtml(content: string, item: ServiceItem, entityNames: readonly string[]): string {
  if (findWordNotice(content) !== null) throw new Error("A notice for a Word file was taken for the wording of a scope of work.");
  const fields = item.fieldValues && typeof item.fieldValues === "object" && !Array.isArray(item.fieldValues) ? (item.fieldValues as Record<string, unknown>) : {};
  const data = {
    service: {
      familyName: item.familyNameSnapshot,
      variantName: item.variantNameSnapshot,
      cadence: item.serviceCadence === "CUSTOM" ? (item.customCadenceLabel ?? "") : codeLabel(item.serviceCadence),
      startDate: dateText(item.startDate),
      endDate: item.endDate ? dateText(item.endDate) : "",
      entityNames: entityNames.join(", "),
      fields: Object.fromEntries(Object.entries(fields).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
    },
  };
  return fillSanitisedHtmlTokens(sanitizeTemplateHtml(content), data);
}
