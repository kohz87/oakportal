import { extractJsonObject } from "@/server/intake/extraction/extract-json-object";
import { aiFinancialReplySchema, type AiFinancialReading } from "./ai-reply-schema";

export type ParsedFinancialReply = { ok: true; value: AiFinancialReading } | { ok: false };

// Reads the model's reply: the JSON object inside it, checked against the reply schema. Any failure is ok: false.
export function parseFinancialReply(text: string): ParsedFinancialReply {
  const json = extractJsonObject(text);
  if (json === null) return { ok: false };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false };
  }
  const parsed = aiFinancialReplySchema.safeParse(raw);
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false };
}
