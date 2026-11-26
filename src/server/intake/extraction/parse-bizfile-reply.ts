import { bizfileExtractionSchema, type BizfileExtraction } from "./bizfile-extraction-schema";
import { blankToNull } from "./blank-to-null";
import { extractJsonObject } from "./extract-json-object";

export type ParsedBizfileReply = { ok: true; value: BizfileExtraction } | { ok: false };

// Strict reading of the model's reply: one JSON object that matches the BizFile schema, or nothing.
export function parseBizfileReply(text: string): ParsedBizfileReply {
  const json = extractJsonObject(text);
  if (json === null) return { ok: false };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false };
  }
  const parsed = bizfileExtractionSchema.safeParse(blankToNull(raw));
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false };
}
