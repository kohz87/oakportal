"use client";

import { useEffect, useRef, useState } from "react";
import { Pill } from "@/components/ui/Pill";
import { SearchField } from "@/components/ui/SearchField";
import type { Party } from "@/lib/templates/party/party-types";
import { searchPartyContactsAction } from "../actions/search-party-contacts-action";

type SearchState = { status: "idle" } | { status: "searching" } | { status: "done"; parties: Party[] } | { status: "error"; message: string };

export interface PartyContactSearchProps {
  chosenKeys: string[];
  single: boolean;
  name: string;
  /** What the list is called for a screen reader. */
  label: string;
  /** Leave out contacts that are companies (only a person can act). */
  hideCompanies?: boolean;
  /** Who is in the list already, under this key or another: they can't be ticked again. */
  taken?: (party: Party) => boolean;
  onToggle: (party: Party) => void;
}

// Any contact in the workspace, found by typing at least two characters. A reply for an older search is ignored, and the search waits a
// moment for typing to settle.
export function PartyContactSearch({ chosenKeys, single, name, label, hideCompanies = false, taken, onToggle }: PartyContactSearchProps) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ status: "idle" });
  const latest = useRef(0);

  useEffect(() => {
    const search = query.trim();
    const ticket = ++latest.current;
    if (search.length < 2) {
      setState({ status: "idle" });
      return;
    }
    setState({ status: "searching" });
    const timer = window.setTimeout(() => {
      void searchPartyContactsAction({ search }).then((result) => {
        if (ticket !== latest.current) return;
        if (!result.ok) setState({ status: "error", message: result.error });
        else setState({ status: "done", parties: hideCompanies ? result.parties.filter((party) => !party.corporate) : result.parties });
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, hideCompanies]);

  return (
    <div className="party-contact-search">
      <SearchField
        placeholder="Search contacts by name or e-mail"
        value={query}
        onChange={setQuery}
        busy={state.status === "searching"}
        announcement={state.status === "searching" ? "Searching…" : ""}
      />
      {state.status === "idle" ? <p className="sub">Type at least 2 letters to search.</p> : null}
      {state.status === "searching" ? <p className="sub">Searching…</p> : null}
      {state.status === "error" ? (
        <p className="form-error" role="alert">
          {state.message}
        </p>
      ) : null}
      {state.status === "done" && state.parties.length === 0 ? <p className="sub">No one matches that search.</p> : null}
      {state.status === "done" && state.parties.length > 0 ? (
        <ul className="party-list" aria-label={label}>
          {state.parties.map((party) => (
            <li key={party.key}>
              <label className="check-row">
                <input type={single ? "radio" : "checkbox"} name={name} checked={chosenKeys.includes(party.key) || taken?.(party) === true} disabled={taken?.(party)} onChange={() => onToggle(party)} />
                <span className="party-name">{party.name}</span>
                {party.detail ? <span className="sub">{party.detail}</span> : null}
                {taken?.(party) ? <span className="sub">Already in the list</span> : null}
                {party.corporate ? <Pill tone="grey">Company</Pill> : null}
              </label>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
