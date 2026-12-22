"use client";

import { useCallback, useRef, useState } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS, type PlaceholderEntry, type RepeatBlock } from "@/lib/templates/placeholder-catalogue";
import { Icon } from "@/components/ui";

export interface PlaceholderMenuProps {
  onPickField: (entry: Pick<PlaceholderEntry, "key">) => void;
  onPickRepeat: (block: RepeatBlock) => void;
  /** The list of the section the cursor is in: its fields about each person come first, and are filled for that person. */
  repeat?: SectionRepeat | null;
}

const GROUPS = ["Company", "Contact", "Firm", "Date"] as const;

// Insert menu for field placeholders and repeat blocks, from the same catalogue the data builder uses.
export function PlaceholderMenu({ onPickField, onPickRepeat, repeat = null }: PlaceholderMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const pick = (action: () => void) => {
    action();
    setOpen(false);
  };
  return (
    <div className="tpl-pop-anchor" ref={ref}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="plus" size={15} />
        Insert field
      </button>
      {open ? (
        <div className="pop tpl-pop-list" role="menu">
          {repeat ? (
            <div role="none">
              <div className="tpl-pop-group">{"For " + REPEAT_LABELS[repeat]}</div>
              {PERSON_FIELDS[repeat].filter((field) => !field.key.endsWith(".isCorporate")).map((field) => (
                <button key={field.key} type="button" role="menuitem" onClick={() => pick(() => onPickField(field))}>
                  {field.label}
                </button>
              ))}
            </div>
          ) : null}
          {GROUPS.map((group) => (
            <div key={group} role="none">
              <div className="tpl-pop-group">{group}</div>
              {PLACEHOLDER_CATALOGUE.filter((entry) => entry.group === group).map((entry) => (
                <button key={entry.key} type="button" role="menuitem" onClick={() => pick(() => onPickField(entry))}>
                  {entry.label}
                </button>
              ))}
            </div>
          ))}
          <div className="tpl-pop-group">Repeat for each</div>
          {REPEAT_BLOCKS.map((block) => (
            <button key={block.list} type="button" role="menuitem" onClick={() => pick(() => onPickRepeat(block))}>
              {block.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
