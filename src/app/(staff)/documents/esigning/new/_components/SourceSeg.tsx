"use client";

import type { KeyboardEvent } from "react";
import { sourceTabForKey } from "../_lib/source-tab-for-key";
import type { SourceChoice } from "./DocumentSourcePanel";

const ITEMS: { value: SourceChoice; label: string }[] = [
  { value: "vault", label: "Document vault" },
  { value: "generated", label: "Generated" },
  { value: "sharepoint", label: "SharePoint" },
  { value: "upload", label: "Upload" },
];

// The source switch as the mockup lays it out: the vault, generated documents, SharePoint and an upload. SharePoint stays disabled, with its reason, until
// it is switched on in the Microsoft 365 connector.
// A tab list: only the chosen tab is in the Tab order, and the arrow keys, Home and End move between tabs.
export function SourceSeg({ value, onChange, sharePointOn }: { value: SourceChoice; onChange: (next: SourceChoice) => void; sharePointOn: boolean }) {
  const enabled = ITEMS.map((item) => item.value).filter((item) => sharePointOn || item !== "sharepoint");
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const next = sourceTabForKey(event.key, value, enabled);
    if (!next) return;
    event.preventDefault();
    onChange(next);
    document.getElementById("doc-source-tab-" + next)?.focus();
  }
  return (
    <div className="seg seg-2col" role="tablist" aria-label="Document source">
      {ITEMS.map((item) => {
        const off = item.value === "sharepoint" && !sharePointOn;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={"doc-source-tab-" + item.value}
            aria-controls="doc-source-panel"
            tabIndex={value === item.value ? 0 : -1}
            onKeyDown={onKeyDown}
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
