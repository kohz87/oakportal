"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { Party } from "@/lib/templates/party/party-types";
import type { OfficerChoice } from "@/server/agreements/list-officer-choices";
import { PartyContactSearch } from "../../../documents/generate/_components/PartyContactSearch";
import { CheckGroup } from "./CheckGroup";

export interface AgreementPeopleGroupProps {
  name: string;
  legend: string;
  /** ticked: ticked from the start. */
  officers: readonly (OfficerChoice & { ticked?: boolean })[];
  /** Whether this person may choose from the contacts too. */
  canPickContacts: boolean;
  errors?: readonly string[];
}

// Who represents the client, or signs for it: the people in office, one line each, and anybody from the contacts, as in the letter itself.
export function AgreementPeopleGroup({ name, legend, officers, canPickContacts, errors }: AgreementPeopleGroupProps) {
  const [added, setAdded] = useState<readonly Party[]>([]);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLSpanElement>(null);
  const taken = (party: Party) => [...officers, ...added].some(({ key }) => key === party.key);
  const close = () => {
    setOpen(false);
    // The keyboard goes back to where the search was opened.
    requestAnimationFrame(() => button.current?.querySelector("button")?.focus());
  };
  return (
    <div className="stack">
      <CheckGroup
        name={name}
        legend={legend}
        options={[
          ...officers.map((one) => ({ value: one.id, label: one.name + " · " + one.role, ...(one.ticked ? { ticked: true as const } : {}) })),
          // Added already ticked; whoever is not wanted after all is unticked, as anybody else.
          ...added.map((one) => ({ value: one.key, label: one.name + " · from the contacts", ticked: true as const })),
        ]}
        emptyText="No current officers."
        errors={errors}
      />
      {open ? (
        <div className="add-person add-person-open add-person-ticks" onKeyDown={(event) => {
            if (event.key === "Escape") close();
            // Enter in the search is not the form's own.
            if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
          }}>
          <b>In the contacts</b>
          <PartyContactSearch
            chosenKeys={[]}
            single={false}
            name={name + "-contacts"}
            label={"Add to " + legend + " from the contacts"}
            hideCompanies
            taken={taken}
            onToggle={(party) => {
              setAdded([...added, party]);
              close();
            }}
          />
          <div className="acts">
            <Button size="sm" onClick={close}>
              Cancel
            </Button>
          </div>
        </div>
      ) : canPickContacts ? (
        <span className="acts" ref={button}>
          <Button size="sm" icon="plus" aria-label={"Add from the contacts to " + legend} onClick={() => setOpen(true)}>
            Add from the contacts
          </Button>
        </span>
      ) : null}
    </div>
  );
}
