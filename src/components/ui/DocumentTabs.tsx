"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { cx } from "./cx";
import type { DocumentTab } from "./document-tab-types";
import { DocumentTabMark } from "./DocumentTabMark";
import { DocumentTabsMore } from "./DocumentTabsMore";
import { fitDocumentTabs } from "./fit-document-tabs";
import { numberEqualNames } from "./number-equal-names";
import { tabKeyTarget } from "./tab-key-target";
import { useElementWidth } from "./use-element-width";

export interface DocumentTabsProps {
  documents: readonly DocumentTab[];
  /** The id of the document on the screen. */
  current: string;
  /** The id of the panel below, which the chosen tab is joined to. It is labelled by "doc-tab-" and the document's id. */
  panelId: string;
  onSelect: (id: string) => void;
}

// The documents of a batch or an envelope as tabs joined to the panel below: green with a check mark once complete. They share the width there is. While each has the room, they have
// their whole name, on up to three lines; else they are low, with only the name of the chosen one whole, and what does not fit is behind "+N" (fitDocumentTabs). A name that is cut is whole in the title; the arrow keys, Home and End go through all documents, also those behind "+N".
export function DocumentTabs({ documents, current, panelId, onSelect }: DocumentTabsProps) {
  const strip = useRef<HTMLDivElement>(null);
  const chosen = useRef<HTMLButtonElement>(null);
  // Set when the keyboard or the list chose a document, whose tab may not be drawn yet.
  const follow = useRef(false);
  const width = useElementWidth(strip);
  const at = Math.max(0, documents.findIndex(({ id }) => id === current));
  const names = numberEqualNames(documents.map(({ name }) => name));
  const { compact, shown, rest } = fitDocumentTabs({ count: documents.length, current: at, width });

  useEffect(() => {
    if (follow.current) chosen.current?.focus();
    follow.current = false;
  }, [current]);

  const go = (id: string) => {
    follow.current = id !== current;
    onSelect(id);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = tabKeyTarget(event.key, at, documents.length);
    if (next === null) return;
    event.preventDefault();
    go(documents[next]!.id);
  };

  return (
    <div className={cx("doc-tabs", compact && "is-compact")} ref={strip}>
      <div role="tablist" aria-label="Documents" className="doc-tabs-list" onKeyDown={onKeyDown}>
        {shown.map((index) => {
          const { id, state, note, count } = documents[index]!;
          const { name, suffix } = names[index]!;
          const selected = index === at;
          const full = name + suffix;
          return (
            <button
              key={id}
              ref={selected ? chosen : undefined}
              type="button"
              role="tab"
              id={"doc-tab-" + id}
              className={cx("doc-tab", selected && "on", state === "done" && "is-done")}
              aria-selected={selected}
              aria-controls={selected ? panelId : undefined}
              aria-label={full + (note ? ", " + note : "")}
              tabIndex={selected ? 0 : -1}
              title={full + (compact && note ? "\n" + note : "")}
              onClick={() => onSelect(id)}
            >
              {compact ? <DocumentTabMark state={state} count={count} /> : null}
              <span className="doc-tab-name">
                <span className="doc-tab-label">{name}</span>
                {suffix ? <span className="doc-tab-num">{suffix}</span> : null}
              </span>
              {compact || !note ? null : <span className={"doc-tab-note is-" + state}>{(state === "done" ? "✓ " : "") + note}</span>}
            </button>
          );
        })}
      </div>
      {rest.length > 0 ? <DocumentTabsMore documents={rest.map((index) => ({ ...documents[index]!, name: names[index]!.name + names[index]!.suffix }))} onPick={go} /> : null}
    </div>
  );
}
