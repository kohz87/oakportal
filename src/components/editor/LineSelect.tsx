"use client";

import { LINE_SIZES, type ParagraphLine } from "@/lib/templates/block-look/block-look-types";

export interface LineSelectProps {
  label: string;
  /** "default": no line; null: the selected paragraphs differ. */
  value: ParagraphLine | "default" | null;
  onPick: (line: ParagraphLine | undefined) => void;
}

const NAMES: Partial<Record<(typeof LINE_SIZES)[number], string>> = { 0.5: "Thin line", 1: "Medium line", 2.25: "Thick line" };

// A line over or under a paragraph, by how thick it is. A line that came from a Word file with another look has a name of its own here and stays until another is picked.
export function LineSelect({ label, value, onPick }: LineSelectProps) {
  const plain = value && value !== "default" && value.style === "single" && NAMES[value.size] ? String(value.size) : null;
  const shown = value === null ? "mixed" : value === "default" ? "" : (plain ?? "other");
  return (
    <label className="tpl-space-row">
      <span>{label}</span>
      <select
        className="input"
        value={shown}
        onChange={(event) => {
          const size = LINE_SIZES.find((one) => String(one) === event.target.value);
          onPick(size ? { style: "single", size, gap: value && value !== "default" ? value.gap : 1 } : undefined);
        }}
      >
        <option value="">No line</option>
        {Object.entries(NAMES).map(([size, name]) => (
          <option key={size} value={size}>
            {name}
          </option>
        ))}
        {shown === "other" ? (
          <option value="other" disabled>
            Line from Word
          </option>
        ) : null}
        {shown === "mixed" ? (
          <option value="mixed" disabled>
            Mixed
          </option>
        ) : null}
      </select>
    </label>
  );
}
