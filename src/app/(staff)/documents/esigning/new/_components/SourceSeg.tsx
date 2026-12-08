"use client";

import type { SourceChoice } from "./DocumentSourcePanel";

const ITEMS: { value: SourceChoice; label: string }[] = [
  { value: "vault", label: "Document vault" },
  { value: "generated", label: "Generated" },
  { value: "sharepoint", label: "SharePoint" },
  { value: "upload", label: "Upload" },
];

// The source switch as the mockup lays it out: the vault, generated documents, SharePoint and an upload. SharePoint stays disabled, with its reason, until
// it is switched on in the Microsoft 365 connector.
export function SourceSeg({ value, onChange, sharePointOn }: { value: SourceChoice; onChange: (next: SourceChoice) => void; sharePointOn: boolean }) {
  return (
    <div className="seg seg-2col" role="tablist" aria-label="Document source">
      {ITEMS.map((item) => {
        const off = item.value === "sharepoint" && !sharePointOn;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={value === item.value}
            className={value === item.value ? "on" : undefined}
            disabled={off}
            title={off ? "SharePoint is switched off. An admin turns it on in Setup › Connectors › Microsoft 365." : undefined}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
