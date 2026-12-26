import { dateText } from "@/lib/labels/date-text";
import { codeLabel } from "@/lib/labels/code-label";
import { printScopeLooks } from "@/lib/templates/agreement/print-scope-looks";
import { fillSanitisedHtmlTokens } from "@/lib/templates/fill-sanitised-html-tokens";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { findWordNotice } from "@/lib/templates/word-section/find-word-notice";
import type { ServiceCadence } from "@/generated/prisma/client";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";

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
// contentJson: the text the wording was written from, when it is known: it says which part of a date prints where.
export function agreementServiceHtml({ content, contentJson }: { content: string; contentJson?: unknown }, item: ServiceItem, entityNames: readonly string[]): string {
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
  const written = isTiptapNode(contentJson) ? printScopeLooks(contentJson, data) : contentJson;
  const words = isTiptapNode(written) && written !== contentJson ? prepareTemplateWrite(written).content : content;
  return fillSanitisedHtmlTokens(sanitizeTemplateHtml(words), data);
}
