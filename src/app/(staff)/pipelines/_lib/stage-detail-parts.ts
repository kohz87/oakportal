import type { DraftRow } from "../[id]/_lib/to-draft-rows";

// The small print under a stage name in the draft: required or not, time limit, branch, description and checklist.
export function stageDetailParts(row: DraftRow): string[] {
  const parts: string[] = [];
  if (!row.isRequired) parts.push("Optional");
  parts.push(row.limitDays ? "Limit " + String(row.limitDays) + (row.limitDays === 1 ? " day" : " days") : "No time limit");
  if (row.branchText) parts.push(row.branchText);
  if (row.description) parts.push(row.description);
  const items = row.checklistText.split("\n").filter((item) => item.trim() !== "");
  if (items.length > 0) parts.push("Checklist: " + items.join(", "));
  return parts;
}
