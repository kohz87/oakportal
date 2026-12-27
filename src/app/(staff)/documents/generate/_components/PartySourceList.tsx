"use client";

import { useState } from "react";
import { Pager } from "@/components/ui/Pager";
import { Pill } from "@/components/ui/Pill";
import { SearchField } from "@/components/ui/SearchField";
import { paginateRows } from "@/lib/sort/paginate-rows";
import type { Party } from "@/lib/templates/party/party-types";
import { filterParties } from "../_lib/filter-parties";

const PAGE_SIZE = 20;

export interface PartySourceListProps {
  parties: Party[];
  chosenKeys: string[];
  single: boolean;
  name: string;
  /** What the list is called for a screen reader. */
  label: string;
  onToggle: (party: Party) => void;
}

// People from one source, each once with their posts. Ticked boxes (radio buttons for a single picker). Past 20 people there is a search
// box and pages of 20.
export function PartySourceList({ parties, chosenKeys, single, name, label, onToggle }: PartySourceListProps) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const { matches, message } = filterParties(parties, query);
  if (parties.length === 0) return <p className="sub">{message}</p>;
  const shown = paginateRows(matches, page, PAGE_SIZE);
  return (
    <div className="party-source-list">
      {parties.length > PAGE_SIZE ? (
        <SearchField
          placeholder="Search these people"
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
        />
      ) : null}
      {message ? (
        <p className="sub" role="status">
          {message}
        </p>
      ) : null}
      <ul className="party-list" aria-label={label}>
        {shown.map((party) => (
          <li key={party.key}>
            <label className="check-row">
              <input type={single ? "radio" : "checkbox"} name={name} checked={chosenKeys.includes(party.key)} onChange={() => onToggle(party)} />
              <span className="party-name">{party.name}</span>
              {party.roles.length > 0 || party.detail ? <span className="sub">{[...party.roles, ...(party.detail ? [party.detail] : [])].join(", ")}</span> : null}
              {party.corporate ? <Pill tone="grey">Company</Pill> : null}
            </label>
          </li>
        ))}
      </ul>
      <Pager page={page} pageSize={PAGE_SIZE} total={matches.length} baseHref="" noun={["person", "people"]} label={label + " pages"} onPage={setPage} />
    </div>
  );
}
