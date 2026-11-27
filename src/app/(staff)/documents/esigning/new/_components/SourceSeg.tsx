"use client";

import type { SourceChoice } from "./DocumentSourcePanel";

const ITEMS: { value: SourceChoice | "sharepoint"; label: string }[] = [
  { value: "vault", label: "Document vault" },
  { value: "generated", label: "Generated" },
  { value: "sharepoint", label: "SharePoint" },
  { value: "upload", label: "Upload" },
];

// The source switch as the mockup lays it out. SharePoint sits in the middle of the switch but is switched off until the
// SharePoint connector arrives (see DECISIONS.md).
export function SourceSeg({ value, onChange }: { value: SourceChoice; onChange: (next: SourceChoice) => void }) {
  return (
    <div className="seg seg-2col" role="tablist" aria-label="Document source">
      {ITEMS.map((item) =>
        item.value === "sharepoint" ? (
          <button key={item.value} type="button" role="tab" aria-selected={false} disabled title="Comes after launch">
            {item.label}
          </button>
        ) : (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={value === item.value}
            className={value === item.value ? "on" : undefined}
            onClick={() => onChange(item.value as SourceChoice)}
          >
            {item.label}
          </button>
        ),
      )}
    </div>
  );
}
