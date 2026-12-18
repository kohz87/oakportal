import { z } from "zod";
import { extractJsonObject } from "@/server/intake/extraction/extract-json-object";
import type { PlacementProposal } from "./placement-types";

const MAX_PROPOSALS = 200;

const proposalSchema = z.object({
  document: z.string().min(1).max(20),
  signer: z.string().min(1).max(20),
  page: z.number().int().min(1),
  x: z.number(),
  y: z.number(),
});

// Reads the model's reply: one JSON object with a fields list. Each item is checked alone and bad ones are dropped.
// Null when there is no usable object at all (not JSON, or no fields list).
export function parsePlacementReply(text: string): PlacementProposal[] | null {
  const json = extractJsonObject(text);
  if (json === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  const fields = (parsed as { fields?: unknown } | null)?.fields;
  if (!Array.isArray(fields)) return null;
  const proposals: PlacementProposal[] = [];
  for (const item of fields) {
    const result = proposalSchema.safeParse(item);
    if (result.success) proposals.push(result.data);
    if (proposals.length >= MAX_PROPOSALS) break;
  }
  return proposals;
}
