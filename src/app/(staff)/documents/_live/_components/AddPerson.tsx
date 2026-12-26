"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Party } from "@/lib/templates/party/party-types";
import { PartyContactSearch } from "../../generate/_components/PartyContactSearch";
import { PartySourceList } from "../../generate/_components/PartySourceList";

export interface AddPersonProps {
  /** What the list is called. */
  title: string;
  /** Unique on the page. */
  name: string;
  /** The company's own people who are not in the list yet: offered first. */
  others: readonly Party[];
  /** Who is in the list already. */
  chosenKeys: readonly string[];
  disabled?: boolean;
  onAdd: (party: Party) => void;
}

// Puts anybody into a list of people of one document: somebody of the company with another post, or anybody in the contacts. Neither the company's record nor the contact is changed.
export function AddPerson({ title, name, others, chosenKeys, disabled = false, onAdd }: AddPersonProps) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <div className="acts add-person">
        <Button size="sm" icon="plus" disabled={disabled} onClick={() => setOpen(true)}>
          Add person
        </Button>
      </div>
    );
  const add = (party: Party) => {
    if (chosenKeys.includes(party.key)) return;
    setOpen(false);
    onAdd(party);
  };
  return (
    <div className="add-person add-person-open">
      {others.length > 0 ? (
        <>
          <b>On the company’s record</b>
          <PartySourceList parties={[...others]} chosenKeys={[]} single={false} name={name + "-company"} label={"Add to " + title + " from the company’s record"} onToggle={add} />
        </>
      ) : null}
      <b>In the contacts</b>
      <PartyContactSearch chosenKeys={[...chosenKeys]} single={false} name={name + "-contacts"} label={"Add to " + title + " from the contacts"} onToggle={add} />
      <p className="sub">Only for this document. The company’s record and the contact stay as they are.</p>
      <div className="acts">
        <Button size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
