import type { TemplateAssetRef } from "./template-file-types";

const SHA256 = /^[a-f0-9]{64}$/;
const MAX_PIN_DEPTH = 5;

// The files behind pinned partial references (oakDocPartials), including the pins inside pins. Anything that is not a valid pin is ignored.
export function collectPinAssets(pins: unknown, depth: number): TemplateAssetRef[] {
  if (!Array.isArray(pins) || depth > MAX_PIN_DEPTH) return [];
  const found: TemplateAssetRef[] = [];
  for (const pin of pins) {
    if (typeof pin !== "object" || pin === null || Array.isArray(pin)) continue;
    const { storageKey, sha256, nested } = pin as Record<string, unknown>;
    if (typeof storageKey === "string" && typeof sha256 === "string" && SHA256.test(sha256)) found.push({ storageKey, sha256, size: null });
    found.push(...collectPinAssets(nested, depth + 1));
  }
  return found;
}
