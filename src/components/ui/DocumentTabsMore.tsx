"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { countNoun } from "@/lib/labels/count-noun";
import { cx } from "./cx";
import type { DocumentTab } from "./document-tab-types";
import { DocumentTabMark } from "./DocumentTabMark";
import { MenuPop } from "./MenuPop";

export interface DocumentTabsMoreProps {
  /** Those that have no tab, with the number of an equal name in it. */
  documents: readonly DocumentTab[];
  onPick: (id: string) => void;
}

// "+3" at the end of the document tabs: the documents that did not fit, in a list with how each stands. Orange while one has something to do, green with a check mark when all are complete.
export function DocumentTabsMore({ documents, onPick }: DocumentTabsMoreProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const popId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const todo = documents.filter(({ state }) => state === "todo").length;
  const done = documents.every(({ state }) => state === "done");
  const label = countNoun(documents.length, "more document") + (done ? ", all complete" : todo > 0 ? ", " + todo + " not complete" : "");
  return (
    <span className="doc-tabs-more" ref={ref}>
      <button type="button" className={cx("doc-tab", done && "is-done", todo > 0 && "is-todo")} aria-label={label} title={label} aria-expanded={open} aria-controls={open ? popId : undefined} onClick={() => setOpen((was) => !was)}>
        {done ? <DocumentTabMark state="done" /> : null}
        <span>{"+" + documents.length}</span>
      </button>
      {open ? (
        <MenuPop label="More documents" id={popId}>
          {documents.map(({ id, name, state, note, count }) => (
            <button
              key={id}
              type="button"
              className="doc-tabs-item"
              onClick={() => {
                close();
                onPick(id);
              }}
            >
              <DocumentTabMark state={state} count={count} />
              <span className="doc-tabs-item-text">
                <span>{name}</span>
                {note ? <span className={"doc-tab-note is-" + state}>{note}</span> : null}
              </span>
            </button>
          ))}
        </MenuPop>
      ) : null}
    </span>
  );
}
