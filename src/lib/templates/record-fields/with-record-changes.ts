import { isRecord } from "@/lib/db/is-record";
import type { TemplateData } from "@/lib/templates/template-data-types";

// The company's data with the values changed for one batch put in their place, by key as they print ("company.address.block"). The data given
// is not touched.
export function withRecordChanges(data: TemplateData, changes: Readonly<Record<string, string>>): TemplateData {
  let result = data;
  for (const [key, value] of Object.entries(changes)) {
    const [head = "", ...rest] = key.split(".");
    const inside = isRecord(result[head]) ? result[head] : {};
    result = { ...result, [head]: rest.length === 0 ? value : withRecordChanges(inside, { [rest.join(".")]: value }) };
  }
  return result;
}
