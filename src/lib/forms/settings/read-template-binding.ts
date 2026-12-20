// The template this form was installed from (Oakcloud buildPublicFormSettings and the template service). Needs a non-empty
// key and a finite version; the other three fields are text or null. Without both, the binding is null.
import type { TemplateBinding } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";

const NO_LIMIT = Number.POSITIVE_INFINITY;

export function readTemplateBinding(s: unknown): TemplateBinding | null {
  const template = asJsonRecord(asJsonRecord(s).template);
  const key = readText(template.key, NO_LIMIT);
  const version = template.version;
  if (key === null || typeof version !== "number" || !Number.isFinite(version)) return null;
  return {
    key,
    version,
    definitionHash: readText(template.definitionHash, NO_LIMIT),
    installedAt: readText(template.installedAt, NO_LIMIT),
    lockedAt: readText(template.lockedAt, NO_LIMIT),
  };
}
