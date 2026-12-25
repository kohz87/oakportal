"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { contactSearchView, type ContactSearch } from "./contact-search-view";
import { searchLinkContactsAction } from "./search-link-contacts-action";

export type ContactPick = { id: string; name: string };

export interface ContactSearchPickerProps {
  chosen: ContactPick | null;
  /** Null when the text changes: a choice that is no longer on screen must not be used. */
  onChoose: (contact: ContactPick | null) => void;
}

// Finds one contact by name or email as the person types, each shown with an email so that two people of one name can be told apart. It gives the
// contact's id. Used where a response or an intake item is linked to a contact.
export function ContactSearchPicker({ chosen, onChoose }: ContactSearchPickerProps) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<ContactSearch>({ text: "", rows: [], failed: false });

  // Searched after a short pause, and the late answer to an old text is dropped.
  useEffect(() => {
    const text = query.trim();
    if (!text) return;
    let stale = false;
    const answer = (rows: ContactSearch["rows"], failed: boolean) => {
      if (!stale) setSearch({ text, rows, failed });
    };
    const timer = setTimeout(() => {
      searchLinkContactsAction(text).then(
        (result) => answer(result.ok ? result.rows : [], !result.ok),
        () => answer([], true),
      );
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query]);

  const { rows, note } = contactSearchView(search, query);
  return (
    <div className="stack">
      <Field label="Search contacts by name or email">
        <TextInput
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            onChoose(null);
          }}
        />
      </Field>
      <div className="list">
        {rows.map((row) => (
          <div key={row.id} className="li">
            <span className="a">
              <b>{row.name}</b>
              {row.email ? <span>{row.email}</span> : null}
            </span>
            <Button type="button" size="sm" aria-label={"Choose " + row.name} aria-pressed={chosen?.id === row.id} onClick={() => onChoose({ id: row.id, name: row.name })}>
              Choose
            </Button>
          </div>
        ))}
      </div>
      {note ? <p className="mut">{note}</p> : null}
      {chosen ? <p className="mut">{"Chosen: " + chosen.name}</p> : null}
    </div>
  );
}
