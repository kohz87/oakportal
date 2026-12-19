import { AI_NEEDS_DEFAULT_TEXT } from "@/lib/ai/ai-needs-default-text";
import type { ExtractFinancialResult } from "./extract-financial-document";

// One short sentence about how the AI reading of an uploaded file went, or null when no reading was asked for.
export function summarizeExtraction(extraction: ExtractFinancialResult | null): string | null {
  if (extraction === null) return null;
  if (extraction.status === "SUCCEEDED") return "Read with AI. Open it to check the details and approve.";
  if (extraction.status === "NOT_CONFIGURED" && extraction.needsDefault) return AI_NEEDS_DEFAULT_TEXT + " The details need to be entered by hand until one is the default.";
  if (extraction.status === "NOT_CONFIGURED") return "No AI connector is set up, so the details need to be entered by hand.";
  return extraction.message;
}
