import { dateText } from "@/lib/labels/date-text";
import { codeLabel } from "@/lib/labels/code-label";
import { fillSanitisedHtmlTokens } from "@/lib/templates/fill-sanitised-html-tokens";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { wordPartialScopeError } from "./word-partial-scope-error";
import type { ServiceCadence } from "@/generated/prisma/client";

type ServiceItem = {
  familyNameSnapshot: string;
  variantNameSnapshot: string;
  serviceCadence: ServiceCadence;
  customCadenceLabel: string | null;
  partialContentSnapshot: string;
  startDate: Date;
  endDate: Date | null;
  fieldValues: unknown;
};

// The scope-of-work wording of one service with its own values filled in ({{service.variantName}}, {{service.startDate}},
// {{service.fields.<name>}} and so on), as safe HTML. A value that is missing stays visible as its {{name}}. Throws when the wording is a Word
// partial (a pinned Word file), which Oakportal cannot fill in yet.
export function agreementServiceHtml(item: ServiceItem, entityNames: readonly string[]): string {
  if (item.partialContentSnapshot.startsWith("<div data-oakdoc-sow=")) {
    throw wordPartialScopeError(item.variantNameSnapshot);
  }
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
  return fillSanitisedHtmlTokens(sanitizeTemplateHtml(item.partialContentSnapshot), data);
}
