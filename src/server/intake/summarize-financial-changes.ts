import { flagLabel } from "@/server/vault/financial/flag-label";
import type { FinancialFlag } from "@/server/vault/financial/financial-types";
import { asRecord } from "./as-record";
import { patchToShownReading } from "./patch-to-shown-reading";
import { shownReadingLines } from "./shown-reading-lines";
import { snapshotToShownReading } from "./snapshot-to-shown-reading";
import type { ChangeLine } from "./summarize-changes";

// A financial proposal (op financialUpdate or financialApprove) as one line per field, so the approver reads the figures
// that would be saved or approved. Returns null for any other proposal. Findings are listed for an approval, which
// the approver must acknowledge again; the agent's own acknowledgement is not carried over.
export function summarizeFinancialChanges(changes: unknown): ChangeLine[] | null {
  const record = asRecord(changes);
  if (!record) return null;
  if (record.op === "financialUpdate") {
    const patch = asRecord(record.patch);
    const shown = patch ? shownReadingLines(patchToShownReading(patch)) : [];
    // An empty list of lines takes every line item away (applyFinancialPatch), so it is said.
    const cleared: ChangeLine[] = Array.isArray(patch?.lines) && patch.lines.length === 0 ? [{ label: "Line items", value: "All removed" }] : [];
    return [{ label: "Proposed change", value: "Save these details (fields not listed stay as they are)" }, ...shown, ...cleared];
  }
  if (record.op === "financialApprove") {
    const snapshot = asRecord(record.snapshot);
    const flags = snapshot && Array.isArray(snapshot.flags) ? (snapshot.flags as FinancialFlag[]) : [];
    const lines: ChangeLine[] = [{ label: "Proposed change", value: "Approve the details below, if the reading is unchanged" }];
    if (snapshot) lines.push(...shownReadingLines(snapshotToShownReading(snapshot)));
    for (const flag of flags) lines.push({ label: "Finding", value: flagLabel(flag) });
    if (flags.length > 0) {
      lines.push({ label: "Acknowledgement", value: "Not carried over. Review and approve it in the vault page to acknowledge the findings yourself." });
    }
    return lines;
  }
  return null;
}
