// The uploaded file naming settings (Oakcloud parseFormFileNameSettings). Only pdfTemplate is read; the old uploadTemplate
// key is ignored. The text is trimmed, blank reads as null, and text longer than 240 is cut.
import type { FileNamingSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";

export function readFileNamingSettings(s: unknown): FileNamingSettings {
  const naming = asJsonRecord(asJsonRecord(s).fileNaming);
  return { pdfTemplate: readText(naming.pdfTemplate, 240) };
}
