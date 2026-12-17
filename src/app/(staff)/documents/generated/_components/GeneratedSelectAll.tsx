"use client";

export interface GeneratedSelectAllProps {
  ids: readonly string[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
}

// One box that ticks every document on this page, or clears them. Indeterminate when some are ticked. Nothing is shown for an empty page.
export function GeneratedSelectAll({ ids, selected, onChange }: GeneratedSelectAllProps) {
  if (ids.length === 0) return null;
  const ticked = ids.filter((id) => selected.includes(id)).length;
  const all = ticked === ids.length;
  return (
    <label className="select-all">
      <input
        type="checkbox"
        checked={all}
        ref={(box) => {
          if (box) box.indeterminate = ticked > 0 && !all;
        }}
        onChange={() => onChange(all ? [] : [...ids])}
      />
      <span>{all ? "All " + ids.length + " selected" : "Select all " + ids.length + " on this page"}</span>
    </label>
  );
}
