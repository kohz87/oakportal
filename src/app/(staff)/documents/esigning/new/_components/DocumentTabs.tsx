"use client";

// Panel tabs for the documents on step 3, joined to the page area below. A tab whose document has no signature field shows a warning.
import { useRef, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui";
import { tabKeyTarget } from "../_lib/tab-key-target";

export interface DocumentTabsProps {
  tabs: { id: string; label: string; fullName: string; missing: boolean }[];
  current: number;
  panelId: string; // id of the page area
  onSelect: (index: number) => void;
}

export function DocumentTabs({ tabs, current, panelId, onSelect }: DocumentTabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = refs.current.findIndex((element) => element === event.currentTarget);
    const next = tabKeyTarget(event.key, index, tabs.length);
    if (next === null) return;
    event.preventDefault();
    onSelect(next);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label="Documents" className="esg-doc-tabs">
      {tabs.map((tab, index) => {
        const selected = index === current;
        const tipId = "doc-tab-tip-" + tab.id;
        return (
          <button
            key={tab.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={"doc-tab-" + tab.id}
            className={"esg-doc-tab" + (selected ? " on" : "")}
            aria-selected={selected}
            aria-controls={panelId}
            aria-label={tab.fullName}
            aria-describedby={tab.missing ? tipId : undefined}
            tabIndex={selected ? 0 : -1}
            title={tab.missing ? undefined : tab.fullName}
            onKeyDown={onKeyDown}
            onClick={() => onSelect(index)}
          >
            {tab.missing ? (
              <span className="esg-doc-tab-warn">
                <Icon name="alert" size={15} />
              </span>
            ) : null}
            <span className="esg-doc-tab-label">{tab.label}</span>
            {tab.missing ? (
              <span role="tooltip" id={tipId} className="esg-doc-tab-tip">
                <span>{tab.fullName}</span>
                <span>No signature field yet</span>
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
