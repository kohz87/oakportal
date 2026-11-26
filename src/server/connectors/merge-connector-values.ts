import type { ConnectorType } from "@/generated/prisma/client";
import { SECRET_KEYS } from "./secret-keys";

// Combines the submitted settings with the saved ones. A blank secret keeps the saved value.
export function mergeConnectorValues(
  type: ConnectorType,
  incoming: Record<string, unknown>,
  existing: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...incoming };
  for (const key of SECRET_KEYS[type]) {
    const submitted = incoming[key];
    if (typeof submitted === "string" && submitted.length > 0) continue;
    const saved = existing[key];
    if (typeof saved === "string" && saved.length > 0) {
      merged[key] = saved;
    } else {
      delete merged[key];
    }
  }
  return merged;
}
