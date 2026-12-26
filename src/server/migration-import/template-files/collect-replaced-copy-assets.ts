import { isRecord } from "@/lib/db/is-record";
import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";
import { collectAgreementAssets } from "./collect-agreement-assets";
import type { TemplateAssetRef } from "./template-file-types";

// The Word files of a copy that "Use this wording" replaced (take-current-scope.ts). Only the audit entry names them then, and without them the agreed text could not be brought back.
export function collectReplacedCopyAssets(entry: { action?: unknown; before?: unknown }): TemplateAssetRef[] {
  return entry.action === SCOPE_CHANGED && isRecord(entry.before) ? collectAgreementAssets(entry.before.partialContentSnapshot) : [];
}
