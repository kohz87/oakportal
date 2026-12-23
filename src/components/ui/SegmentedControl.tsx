"use client";

export interface SegmentedItem {
  value: string;
  label: string;
  count?: number;
  /** What is still to do behind a button, or that it is complete: a number or a check mark in its colour, and in words for a screen reader. */
  mark?: { tone: "orange" | "green"; text: string; label: string };
}

export interface SegmentedControlProps {
  items: readonly SegmentedItem[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /** Keeps the pill compact and left-packed on phones instead of spanning the line. */
  compact?: boolean;
  /** On phones, three buttons to a line that share it evenly (a long group of tabs that must wrap). */
  thirds?: boolean;
  /** Two buttons to a line at every width, in equal cells (a short list in a narrow card). */
  grid?: boolean;
}

export function SegmentedControl({ items, value, onChange, label, compact, thirds, grid }: SegmentedControlProps) {
  return (
    <div className={["seg", compact ? "seg-compact" : "", thirds ? "seg-thirds" : "", grid ? "seg-grid" : ""].filter(Boolean).join(" ")} role="tablist" aria-label={label}>
      {items.map((item) => {
        const on = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={on}
            className={on ? "on" : undefined}
            onClick={() => onChange(item.value)}
          >
            {item.label}
            {item.count !== undefined ? (
              <>
                {" "}
                <span className="n">{item.count}</span>
              </>
            ) : null}
            {item.mark ? (
              <>
                {" "}
                <span className={"n n-" + item.mark.tone} aria-hidden="true">
                  {item.mark.text}
                </span>
                <span className="sr-only">{item.mark.label}</span>
              </>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
