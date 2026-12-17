"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, Icon, MenuPop } from "@/components/ui";
import { useDismiss } from "@/components/shell/useDismiss";

// Shows which of the signer's documents is open, with its progress, and opens a list of all of them to pick another. Used
// instead of tabs, which wrap or fold into "More" with three or more documents.
export function DocumentPicker({ documents, activeId, onPick }: {
  documents: { id: string; name: string; progress: string }[];
  activeId: string;
  onPick(id: string): void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const popId = useId();
  const close = () => setOpen(false);
  useDismiss(ref, open, close);
  // The list opens on the open document, not the first one. This runs after the list has put focus on its first item.
  useEffect(() => {
    if (!open) return;
    // No ring when the list was opened by a click, as on the first item.
    const quiet = !document.activeElement?.matches(":focus-visible");
    ref.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus(quiet ? ({ focusVisible: false } as FocusOptions) : undefined);
  }, [open]);
  const found = documents.findIndex((doc) => doc.id === activeId);
  const index = found < 0 ? 0 : found;
  const active = documents[index];
  if (!active) return null;

  return (
    <div className="sgn-picker" ref={ref}>
      <Button aria-expanded={open} aria-controls={open ? popId : undefined} title={active.name} onClick={() => setOpen(!open)}>
        <span className="sgn-picker-count">Document {index + 1} of {documents.length}:</span>{" "}
        <span className="sgn-picker-name">{active.name}</span>
        <Icon name="down" size={16} />
      </Button>
      {open ? (
        <MenuPop label="Documents" id={popId}>
          {documents.map((doc) => {
            const current = doc.id === active.id;
            return (
              <button
                key={doc.id}
                type="button"
                title={doc.name}
                aria-current={current ? "true" : undefined}
                onClick={() => {
                  close();
                  onPick(doc.id);
                }}
              >
                <span className="sgn-picker-name">{doc.name}</span>{" "}
                <span className="foot-note">{doc.progress}</span>
              </button>
            );
          })}
        </MenuPop>
      ) : null}
    </div>
  );
}
