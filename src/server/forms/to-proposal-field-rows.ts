import { ValidationError } from "@/lib/errors";
import type { MappingTarget } from "./mapping-targets";

export interface MappedAnswer {
  target: MappingTarget;
  label: string;
  incoming: unknown;
}

export interface ProposalFieldRow {
  fieldKey: string;
  label: string;
  currentValue: unknown;
  incomingValue: unknown;
}

// One proposal field per mapped answer. currentValue is null when nothing is on file (a new record is valid).
// Two answers mapped to the same record field are refused, because a proposal field key must be unique.
export function toProposalFieldRows(
  mapped: readonly MappedAnswer[],
  current: Partial<Record<MappingTarget, unknown>>,
): ProposalFieldRow[] {
  const seen = new Set<string>();
  const rows: ProposalFieldRow[] = [];
  for (const entry of mapped) {
    if (seen.has(entry.target)) {
      throw new ValidationError("Two questions are mapped to the same field.", { [entry.target]: ["Mapped twice."] });
    }
    seen.add(entry.target);
    rows.push({
      fieldKey: entry.target,
      label: entry.label,
      currentValue: current[entry.target] ?? null,
      incomingValue: entry.incoming,
    });
  }
  return rows;
}
