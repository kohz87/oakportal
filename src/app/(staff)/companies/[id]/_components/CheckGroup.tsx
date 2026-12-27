"use client";

import { useState, type ReactNode } from "react";
import { TextInput } from "@/components/ui";
import { FieldMessages } from "../../../_shared/FieldMessages";

export interface CheckGroupProps {
  name: string;
  legend: string;
  /** ticked: ticked from the start, for one just added to the list. */
  options: readonly { value: string; label: string; ticked?: true }[];
  emptyText: ReactNode;
  /** Shown under a search that matches nothing, for example "No company matches." */
  noMatchText?: string;
  /** For a long list: a search box above it, the ticked rows first, and only a few of the others until the person types. */
  searchable?: boolean;
  /** A message for this group, shown under it. */
  errors?: readonly string[];
  /** The key of fieldErrors the message came from, when it is not the boxes' name (the services boxes fail as "items"). */
  errorKey?: string;
}

const SHOWN_UNTICKED = 8;

// A set of checkboxes that post under one name. Used by the new-agreement form (mockup .fs and .tgl).
export function CheckGroup({ name, legend, options, emptyText, noMatchText = "Nothing matches.", searchable = false, errors, errorKey }: CheckGroupProps) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  let rows = options;
  let hidden = 0;
  if (searchable) {
    const chosen = options.filter((o) => ticked.has(o.value));
    const others = options.filter((o) => !ticked.has(o.value) && (needle === "" || o.label.toLowerCase().includes(needle)));
    const limit = needle === "" ? SHOWN_UNTICKED : others.length;
    rows = [...chosen, ...others.slice(0, limit)];
    hidden = others.length - Math.min(limit, others.length);
  }
  function toggle(value: string, on: boolean) {
    setTicked((cur) => {
      const next = new Set(cur);
      if (on) next.add(value);
      else next.delete(value);
      return next;
    });
  }
  return (
    <fieldset className="fs field">
      <legend>{legend}</legend>
      {options.length === 0 ? <p className="foot-note">{emptyText}</p> : null}
      {searchable && options.length > SHOWN_UNTICKED ? (
        <TextInput
          type="search"
          value={query}
          placeholder="Search by name"
          aria-label={"Search: " + legend}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
        />
      ) : null}
      {rows.map((option, index) => (
        <label key={option.value} className="tgl">
          <input
            type="checkbox"
            name={name}
            value={option.value}
            aria-invalid={errors && errors.length > 0 && index === 0 ? true : undefined}
            {...(searchable ? { checked: ticked.has(option.value), onChange: (e: React.ChangeEvent<HTMLInputElement>) => toggle(option.value, e.target.checked) } : { defaultChecked: option.ticked })}
          />
          <span>
            <b>{option.label}</b>
          </span>
        </label>
      ))}
      {searchable && hidden > 0 ? <p className="foot-note">{needle === "" ? hidden + " more. Type a name to find them." : hidden + " more"}</p> : null}
      {searchable && needle !== "" && rows.length === 0 ? <p className="foot-note">{noMatchText}</p> : null}
      <FieldMessages name={errorKey ?? name} messages={errors} />
    </fieldset>
  );
}
