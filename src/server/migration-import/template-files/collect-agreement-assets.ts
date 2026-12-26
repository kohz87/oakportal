import { readWordPin } from "@/lib/templates/word-section/read-word-pin";
import { collectPinAssets } from "./collect-pin-assets";
import type { TemplateAssetRef } from "./template-file-types";

// The Word files an agreement's copy of a scope of work names (its text column, as Oakcloud wrote it), with those inside them. Often nothing else names them any more: the section has
// moved on since. Text and anything else gives none.
export function collectAgreementAssets(copy: unknown): TemplateAssetRef[] {
  const pin = typeof copy === "string" ? readWordPin(copy) : null;
  return pin ? collectPinAssets([pin], 0) : [];
}
