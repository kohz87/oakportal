"use client";

import { useState } from "react";
import { Icon } from "@/components/ui";
import { SearchField } from "@/components/ui/SearchField";
import { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import { AGREEMENT_FIELDS } from "@/lib/templates/agreement/agreement-fields";
import { ASKED_DATES } from "@/lib/templates/field-look/asked-dates";
import { FIELD_TYPE_LABELS } from "@/lib/templates/fields/field-type-labels";
import type { TemplateField } from "@/lib/templates/own-fields/template-fields";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS, type RepeatBlock } from "@/lib/templates/placeholder-catalogue";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { dateLookExample } from "./date-look-example";
import { keepMenuInWindow } from "./keep-menu-in-window";
import type { DateLook } from "./write-field";

export interface FieldListProps {
  fields: readonly TemplateField[];
  /** The list of the section the cursor is in: its fields about each person are filled for that person. */
  repeat: SectionRepeat | null;
  /** The selected words, which can become a field. */
  words: string | null;
  /** Where it goes in, in words. */
  place?: string | null;
  /** name: what was searched for without finding it. */
  onNew: (name: string) => void;
  onChange: (field: TemplateField) => void;
  /** look: how a date prints. */
  onPick: (key: string, look: DateLook | null) => void;
  onRepeat: (block: RepeatBlock) => void;
}

type Item = { id: string; label: string; note?: string; onPick: () => void; field?: TemplateField };

// What Insert field offers: a new field first, then those of this text, then what the records fill in. The long groups open when they are pressed; a search looks through all of them. A date goes in once it is said how it
// prints, in the same menu.
export function FieldList({ fields, repeat, words, place = null, onNew, onChange, onPick, onRepeat }: FieldListProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [date, setDate] = useState<{ key: string; label: string } | null>(null);
  if (date) {
    return (
      <div key="date" ref={keepMenuInWindow} className="pop tpl-pop-list tpl-field-pop" role="menu" aria-label={date.label + " prints as"}>
        <div className="tpl-pop-group">{date.label + " prints as"}</div>
        {ASKED_DATE_LOOKS.map((look) => (
          <button key={dateLookExample(look)} type="button" role="menuitem" onClick={() => onPick(date.key, look)}>
            {dateLookExample(look)}
          </button>
        ))}
      </div>
    );
  }
  const wanted = search.trim().toLowerCase();
  const record = (group: string): Item[] => PLACEHOLDER_CATALOGUE.filter((entry) => entry.group === group).map(({ key, label }) => ({ id: key, label, onPick: () => onPick(key, null) }));
  // One asked about each person has a meaning only where a section prints for each of them.
  const here = fields.filter(({ key }) => !key.startsWith("item.") || repeat !== null);
  const groups: { title: string; folded?: true; items: Item[] }[] = [
    { title: "Fields of this text", items: here.map((field) => ({ id: field.key, label: field.label, note: field.key.startsWith("item.") ? "each person" : FIELD_TYPE_LABELS[field.type], onPick: () => (field.type === "date" ? setDate(field) : onPick(field.key, null)), field })) },
    { title: repeat ? "For " + REPEAT_LABELS[repeat] : "", items: repeat ? PERSON_FIELDS[repeat].filter(({ key }) => !key.endsWith(".isCorporate")).map(({ key, label }) => ({ id: key, label, onPick: () => onPick(key, null) })) : [] },
    { title: "Date to ask for", items: ASKED_DATES.filter(({ key }) => !here.some((field) => field.key === key)).map((one) => ({ id: one.key, label: one.label, onPick: () => setDate(one) })) },
    ...["Company", "Contact", "Firm", "Date"].map((group) => ({ title: group, folded: true as const, items: record(group) })),
    { title: "Agreement", folded: true, items: AGREEMENT_FIELDS.filter(({ key }) => !here.some((field) => field.key === key)).map((one) => ({ id: one.key, label: one.label, onPick: () => (one.isDate ? setDate(one) : onPick(one.key, null)) })) },
    { title: "Repeat for each", folded: true, items: REPEAT_BLOCKS.map((block) => ({ id: block.list, label: block.label, onPick: () => onRepeat(block) })) },
  ];
  const shown = groups.map((group) => ({ ...group, items: wanted === "" || group.title.toLowerCase().includes(wanted) ? group.items : group.items.filter(({ label }) => label.toLowerCase().includes(wanted)) })).filter(({ items }) => items.length > 0);
  return (
    <div key="fields" ref={keepMenuInWindow} className="pop tpl-pop-list tpl-field-pop">
      <SearchField className="tpl-field-search" placeholder="Search fields" value={search} onChange={setSearch} />
      {place ? <p className="foot-note tpl-field-where">{place}</p> : null}
      <div role="menu" aria-label="Insert field" className="tpl-field-menu">
        <button type="button" role="menuitem" className="tpl-field-new" onClick={() => onNew(shown.length === 0 ? search.trim() : "")}>
          <Icon name="plus" size={15} />
          {words ? "Make this a field" : "New field"}
        </button>
        {fields.length === 0 && wanted === "" ? <p className="foot-note">For what differs each time: an amount, a date, a name. It is asked beside each new document.</p> : null}
        {shown.length === 0 ? <p className="foot-note" role="status">No field with these words. Press New field to make it.</p> : null}
        {shown.map(({ title, folded, items }) => {
          const isOpen = !folded || wanted !== "" || open === title;
          return (
            <div key={title} role="none">
              {folded && wanted === "" ? (
                <button type="button" role="menuitem" className="tpl-field-fold" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : title)}>
                  {title}
                  <Icon name="chevron" size={15} />
                </button>
              ) : (
                <div className="tpl-pop-group">{title}</div>
              )}
              {isOpen
                ? items.map(({ id, label, note, onPick: pick, field }) => (
                    <div key={id} role="none" className="tpl-field-row">
                      <button type="button" role="menuitem" onClick={pick}>
                        <span>{label}</span>
                        {note ? <span className="mut">{note}</span> : null}
                      </button>
                      {field ? (
                        <button type="button" role="menuitem" className="tpl-field-change" aria-label={"Change " + label} onClick={() => onChange(field)}>
                          Change
                        </button>
                      ) : null}
                    </div>
                  ))
                : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
