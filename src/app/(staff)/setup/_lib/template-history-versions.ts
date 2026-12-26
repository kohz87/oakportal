import type { HistoryVersion } from "@/components/history/history-types";
import { codeLabel } from "@/lib/labels/code-label";
import { composedFromSchema } from "@/lib/templates/sections/composed-from";
import { templateVersionReasonSchema, TEMPLATE_VERSION_REASON_LABELS } from "@/lib/templates/sections/template-version-reason";

type VersionRow = { version: number; reason: string; restoredFrom: number | null; createdAt: Date; savedByName: string | null; details?: unknown };

// The rows of a template's or standard clause's history, in the shared history screen's shape.
export function templateHistoryVersions(rows: readonly VersionRow[]): HistoryVersion[] {
  return rows.map((row) => {
    const reason = templateVersionReasonSchema.safeParse(row.reason).data;
    const from = reason === "composed" ? composedFromSchema.safeParse(row.details).data : undefined;
    return {
      number: row.version,
      what: row.restoredFrom !== null ? "Restored version " + row.restoredFrom : reason ? TEMPLATE_VERSION_REASON_LABELS[reason] + (from ? " of " + from.sources.map((source) => source.name).join(", ") : "") : codeLabel(row.reason.toUpperCase()),
      // The version from before history began was never signed; any other without a name is by someone who has left.
      who: row.savedByName ?? (reason === "before_history" ? null : "A former user"),
      at: row.createdAt,
    };
  });
}
