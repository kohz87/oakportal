"use client";

export interface SegmentedItem {
  value: string;
  label: string;
  count?: number;
}

export interface SegmentedControlProps {
  items: readonly SegmentedItem[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /** Keeps the pill compact and left-packed on phones instead of spanning the line. */
  compact?: boolean;
}

export function SegmentedControl({ items, value, onChange, label, compact }: SegmentedControlProps) {
  return (
    <div className={compact ? "seg seg-compact" : "seg"} role="tablist" aria-label={label}>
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
          </button>
        );
      })}
    </div>
  );
}
