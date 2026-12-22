import { AI_MAKE_DEFAULT_HINT, AI_NEEDS_DEFAULT_CLAUSE } from "@/lib/ai/ai-needs-default-text";
import { countNoun } from "@/lib/labels/count-noun";
import type { FallbackReason } from "./placement-types";

export type PlacementOutcome =
  | { kind: "AI"; count: number; stillMissing: boolean; unreadable: string[] }
  | { kind: "FALLBACK"; reason: FallbackReason; count: number }
  | { kind: "BLOCKS"; count: number; unassigned: string[] }
  | { kind: "NOTHING_MISSING" }
  | { kind: "NOTHING_TO_PLACE" };

const FALLBACK_START: Record<FallbackReason, string> = {
  NOT_SET_UP: "No AI connector is set up, so the standard placement was used.",
  NEEDS_DEFAULT:
    AI_NEEDS_DEFAULT_CLAUSE + ", so the standard placement was used. " + AI_MAKE_DEFAULT_HINT,
  UNREADABLE: "A document could not be read, so the standard placement was used.",
  FAILED: "The AI could not be used, so the standard placement was used.",
  UNUSABLE: "The AI suggested no usable places, so the standard placement was used.",
  NO_TEXT: "The documents have no readable text, so the standard placement was used.",
};

// The one line the step shows after Auto-place signature block. Wording follows the spec table; counts use "1 field" / "N fields".
export function placementNotice(outcome: PlacementOutcome): string {
  const placedLine = (count: number) => "Placed " + countNoun(count, "field") + "; check " + (count === 1 ? "it" : "them") + " before sending.";
  if (outcome.kind === "BLOCKS") {
    const placed = outcome.count === 0 ? "No fields were added to the signature blocks of the documents." : placedLine(outcome.count).replace(";", " on the signature blocks of the documents;");
    return outcome.unassigned.length === 0 ? placed : placed + " Choose who signs for: " + outcome.unassigned.join("; ") + ".";
  }
  if (outcome.kind === "NOTHING_MISSING") return "Every signer already has a signature field on every document. Nothing was added.";
  if (outcome.kind === "NOTHING_TO_PLACE") return "Add a document and a signer first. Nothing was added.";
  if (outcome.kind === "FALLBACK") {
    const placed = outcome.count === 0 ? "No fields were added." : placedLine(outcome.count);
    return FALLBACK_START[outcome.reason] + " " + placed;
  }
  const parts = [placedLine(outcome.count)];
  if (outcome.stillMissing) parts.push("Some signers or documents still need a signature field.");
  if (outcome.unreadable.length > 0) {
    parts.push("No readable text in " + outcome.unreadable.join(", ") + ": place those fields yourself.");
  }
  return parts.join(" ");
}
