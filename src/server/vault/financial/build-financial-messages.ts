import type { AiMessage } from "@/lib/ai/types";
import { FINANCIAL_SYSTEM_PROMPT } from "./financial-system-prompt";

// The two messages sent to the model. The text and the note must already be masked by the caller.
export function buildFinancialMessages(text: string, note: string | null): AiMessage[] {
  const context = note ? "\n\nStaff note (context only):\n" + note : "";
  return [
    { role: "system", content: FINANCIAL_SYSTEM_PROMPT },
    { role: "user", content: "Document text:\n" + text + context },
  ];
}
