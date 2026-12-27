"use client";

import { useCallback, useRef, useState } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";
import { SearchField } from "@/components/ui/SearchField";
import { keepMenuInWindow } from "./fields/keep-menu-in-window";

export interface PartialOption {
  name: string;
  label: string;
  /** The heading kept beside its wording, put in above the link. */
  heading?: string | null;
}

export interface PartialMenuProps {
  partials: readonly PartialOption[];
  onPick: (partial: PartialOption) => void;
}

// From so many sections on they are searched instead of read through.
const SEARCHED_FROM = 8;

// Insert menu for the sections of the library ({{> name}}), wholly in the window like Insert field. Each is put in as lines of its own (put-link.ts).
export function PartialMenu({ partials, onPick }: PartialMenuProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const wanted = search.trim().toLowerCase();
  const found = partials.filter(({ label }) => label.toLowerCase().includes(wanted));
  return (
    <div className="tpl-pop-anchor" ref={ref}>
      <button
        type="button"
        className="btn sm"
        aria-expanded={open}
        onClick={() => {
          setSearch("");
          setOpen(!open);
        }}
      >
        <Icon name="docs" size={15} />
        From the library
      </button>
      {open ? (
        <div ref={keepMenuInWindow} className="pop tpl-pop-list tpl-field-pop">
          {partials.length >= SEARCHED_FROM ? <SearchField className="tpl-field-search" placeholder="Search sections" value={search} onChange={setSearch} announcement={wanted === "" ? "" : found.length + " found"} /> : null}
          {found.length === 0 ? <span className="tpl-pop-group">{partials.length === 0 ? "No sections yet" : "No section with these words"}</span> : null}
          <div role="menu" aria-label="Sections of the library" className="tpl-field-menu">
            {found.map((partial) => (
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
        </div>
      ) : null}
    </div>
  );
}
