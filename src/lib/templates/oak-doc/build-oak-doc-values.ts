import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";
import type { TemplateData } from "@/lib/templates/template-data-types";
import { agreementTermText } from "./agreement-term-text";
import { formatPatternDate } from "./format-pattern-date";
import { isoFromText } from "./iso-from-text";
import { OAK_DOC_SCALAR_SOURCES } from "./oak-doc-scalar-sources";

// The printed value of each Oakcloud field tag, from the data Oakportal already collects: the company record and primary contact,
// the batch's typed values (the fields only a person can answer, blank until answered), an agreement's dates, who generated the
// document, and whether more than one director or shareholder is listed. A tag with no value in the data is left out.
export function buildOakDocValues(input: {
  data: TemplateData;
  master: Readonly<Record<string, string>>;
  askedTags: readonly string[];
  generatedBy: string | null;
  directorCount: number;
  shareholderCount: number;
  // Values the company record supplies beyond the standard data (address parts, activities, auditor, capital).
  extra?: Readonly<Record<string, string>>;
}): Record<string, string> {
  const scope = { data: input.data, aliases: {} };
  const values: Record<string, string> = {};
  for (const [tag, path] of Object.entries(OAK_DOC_SCALAR_SOURCES)) {
    const text = formatTokenValue(lookupPath(scope, path));
    // Every company detail Oakportal knows is always set, "" when there is none, so a condition on it is false rather than unknown.
    values[tag] = text ?? "";
  }
  for (const tag of input.askedTags) values[tag] = input.master[tag] ?? "";
  // An agreement's batch carries its own dates; an agreement without an effective date takes effect on its agreement date.
  const agreementDate = input.master["agreement.date"];
  if (agreementDate) {
    values["agreement.agreementDate"] = agreementDate;
    values["agreement.effectiveDate"] = input.master["agreement.effectiveDate"] || agreementDate;
    values["agreement.termMonths"] = input.master["agreement.termMonths"] ?? "";
    values["agreement.term"] = agreementTermText(input.master["agreement.termMonths"] ?? "");
  }
  // A resolution date typed in the wizard prints as "1 Dec 2026" whichever way it was typed.
  const resolutionDate = isoFromText(input.master["resolution.date"]);
  if (resolutionDate) values["resolution.date"] = formatPatternDate(resolutionDate) ?? values["resolution.date"] ?? "";
  Object.assign(values, input.extra ?? {});
  if (input.generatedBy) {
    values["system.generatedBy"] = input.generatedBy;
    values["system.preparerName"] = input.generatedBy;
  }
  values["directors.isPlural"] = input.directorCount > 1 ? "Yes" : "";
  values["shareholders.isPlural"] = input.shareholderCount > 1 ? "Yes" : "";
  return values;
}
