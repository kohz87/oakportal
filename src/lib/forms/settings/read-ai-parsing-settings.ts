// The AI parsing settings (Oakcloud parseFormAiSettings). enabled is on only when stored true. customContext is trimmed,
// blank reads as null, and text longer than 10000 is cut.
import type { AiParsingSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";

export function readAiParsingSettings(s: unknown): AiParsingSettings {
  const ai = asJsonRecord(asJsonRecord(s).aiParsing);
  return {
    enabled: ai.enabled === true,
    customContext: readText(ai.customContext, 10000),
  };
}
