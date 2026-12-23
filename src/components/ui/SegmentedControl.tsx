"use client";

export interface SegmentedItem {
  value: string;
  label: string;
  count?: number;
  /** What the number counts, for a screen reader ("3 blanks"). */
  countLabel?: string;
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
                <span className="n" aria-hidden={item.countLabel ? true : undefined}>
                  {item.count}
                </span>
                {item.countLabel ? <span className="sr-only">{item.countLabel}</span> : null}
              </>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
