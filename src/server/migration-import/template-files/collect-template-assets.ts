import { collectPinAssets } from "./collect-pin-assets";
import type { TemplateAssetRef } from "./template-file-types";

const SHA256 = /^[a-f0-9]{64}$/;

// Every Word file a template's (or partial's) contentJson points at: its own file (oakDoc) and the pinned partial files (oakDocPartials).
// Accepts the JSON as an object or as text. A record that is not a valid reference is ignored.
export function collectTemplateAssets(contentJson: unknown): TemplateAssetRef[] {
  let json = contentJson;
  if (typeof json === "string") {
    try {
      json = JSON.parse(json);
    } catch {
      return [];
    }
  }
  if (typeof json !== "object" || json === null || Array.isArray(json)) return [];
  const { oakDoc, oakDocPartials } = json as Record<string, unknown>;
  const found: TemplateAssetRef[] = [];
  if (typeof oakDoc === "object" && oakDoc !== null && !Array.isArray(oakDoc)) {
    const { storageKey, sha256, fileSize } = oakDoc as Record<string, unknown>;
    if (typeof storageKey === "string" && typeof sha256 === "string" && SHA256.test(sha256)) {
      found.push({ storageKey, sha256, size: typeof fileSize === "number" && Number.isInteger(fileSize) && fileSize >= 0 ? fileSize : null });
    }
  }
  found.push(...collectPinAssets(oakDocPartials, 0));
  return found;
}
