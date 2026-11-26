import { createHash } from "node:crypto";
import { canonicalJson } from "./canonical-json";

// SHA-256 of the canonical definition. DeadlineRuleVersion.configHash stores it; drafts are compared by it.
export function definitionConfigHash(definition: unknown): string {
  return createHash("sha256").update(canonicalJson(definition)).digest("hex");
}
