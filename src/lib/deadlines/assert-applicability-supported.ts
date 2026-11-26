import { z } from "zod";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

// The engine receives no company facts, so only an unconditional applicability (no conditions) is
// accepted. Anything else would need facts the engine does not have, and must not be guessed.
const unconditional = z.union([
  z.strictObject({}),
  z.strictObject({ schemaVersion: z.literal(1), kind: z.literal("ALL"), conditions: z.tuple([]) }),
]);

export function assertApplicabilitySupported(applicability: unknown): void {
  parseOrThrow(unconditional, applicability);
}
