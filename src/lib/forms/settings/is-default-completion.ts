// True when a completion section holds only Oakcloud's defaults: no review step (stored false), PDF actions shown (true) and
// no text. Such a section is removed rather than stored (Oakcloud writeFormCompletionSettings). Any other key, even an
// unknown one, makes the section non-default so that nothing is lost.
import { readText } from "@/lib/forms/read-json/read-text";

const TEXT_KEYS = ["reviewTitle", "reviewIntro", "submitLabel", "successTitle", "successMessage"];

export function isDefaultCompletion(section: Record<string, unknown>): boolean {
  return Object.entries(section).every(([key, value]) => {
    if (key === "reviewStep") return value === false;
    if (key === "showPdfActions") return value === true;
    if (TEXT_KEYS.includes(key)) return readText(value, Number.POSITIVE_INFINITY) === null;
    return false;
  });
}
