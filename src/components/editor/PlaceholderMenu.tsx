"use client";

import { useCallback, useRef, useState } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import { ASKED_DATES } from "@/lib/templates/field-look/asked-dates";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS, type PlaceholderEntry, type RepeatBlock } from "@/lib/templates/placeholder-catalogue";
import { Icon } from "@/components/ui";

export interface PlaceholderMenuProps {
  onPickField: (entry: Pick<PlaceholderEntry, "key">) => void;
  /** A date to ask for, in the look that was picked. */
  onPickDate: (key: string, look: (typeof ASKED_DATE_LOOKS)[number]) => void;
  onPickRepeat: (block: RepeatBlock) => void;
  /** The list of the section the cursor is in: its fields about each person come first, and are filled for that person. */
  repeat?: SectionRepeat | null;
}

const GROUPS = ["Company", "Contact", "Firm", "Date"] as const;
const EXAMPLE = "2026-12-23";

// Insert menu for field placeholders and repeat blocks, from the same catalogue the data builder uses. The dates to ask for come before the long list of record fields; one goes in once it is said how it prints, in the same menu.
export function PlaceholderMenu({ onPickField, onPickDate, onPickRepeat, repeat = null }: PlaceholderMenuProps) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<(typeof ASKED_DATES)[number] | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    setDate(null);
  }, []);
  useDismiss(ref, open, close);
  const pick = (action: () => void) => {
    action();
    close();
  };
  return (
    <div className="tpl-pop-anchor" ref={ref}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <Icon name="plus" size={15} />
        Insert field
      </button>
      {open && date ? (
        <div className="pop tpl-pop-list" role="menu" aria-label={date.label + " prints as"}>
          <div className="tpl-pop-group">{date.label + " prints as"}</div>
          {ASKED_DATE_LOOKS.map((look) => {
            const example = look.map((part) => ("words" in part ? part.words : formatPatternDate(EXAMPLE, part.pattern))).join("");
            return (
              <button key={example} type="button" role="menuitem" onClick={() => pick(() => onPickDate(date.key, look))}>
                {example}
              </button>
            );
          })}
        </div>
      ) : open ? (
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
          <div className="tpl-pop-group">Date to ask for</div>
          {ASKED_DATES.map((one) => (
            <button key={one.key} type="button" role="menuitem" onClick={() => setDate(one)}>
              {one.label}
            </button>
          ))}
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
