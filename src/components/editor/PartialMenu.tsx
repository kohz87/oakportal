"use client";

import { useCallback, useRef, useState } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";

export interface PartialOption {
  name: string;
  label: string;
}

export interface PartialMenuProps {
  partials: readonly PartialOption[];
  onPick: (partial: PartialOption) => void;
}

// Insert menu for partial references ({{> name}}). Each partial is inserted as its own paragraph.
export function PartialMenu({ partials, onPick }: PartialMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <div className="tpl-pop-anchor" ref={ref}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="docs" size={15} />
        Insert partial
      </button>
      {open ? (
        <div className="pop tpl-pop-list" role="menu">
          {partials.length === 0 ? <span className="tpl-pop-group">No partials yet</span> : null}
          {partials.map((partial) => (
            <button
              key={partial.name}
              type="button"
              role="menuitem"
              onClick={() => {
                onPick(partial);
                setOpen(false);
              }}
            >
              {partial.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
