import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import { documentRecordKeys } from "./document-record-keys";
import { printedRecordKeys } from "./printed-record-keys";
import type { DocumentPlan } from "./section-plan";

// The record fields of one company whose change is sent: the ones its Oakportal documents print or a section they may still have is decided by,
// and the ones the server found in its Word files. record: what the server returned for this company, or undefined while that is not known:
// then the fields the Word templates name stand in, and the server decides.
export function sendableRecordKeys(plan: readonly DocumentPlan[], companyId: string, record: ConfigureDetails[string]["record"] | undefined): Set<string> {
  const own = plan.filter((one) => one.companyId === companyId);
  const oakportal = own.filter(({ template }) => template.version !== undefined);
  const printable = new Set(oakportal.flatMap(({ template }) => printedRecordKeys(template)));
  const word = own.filter(({ template }) => template.version === undefined);
  return new Set([
    ...oakportal.flatMap((one) => [...documentRecordKeys(one), ...one.asked]).filter((key) => printable.has(key)),
    ...(word.length === 0 ? [] : record ? record.map(({ key }) => key) : word.flatMap((one) => documentRecordKeys(one))),
  ]);
}
