"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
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
  const box = useRef<HTMLDivElement>(null);
  // Where the keyboard goes next: to the search once this is open, to the button again after Cancel, and to whoever was added (their first box, else their switch) as soon as they are in the list.
  const next = useRef<"search" | "button" | { person: string } | null>(null);
  useEffect(() => {
    const to = next.current;
    if (to === null || !box.current) return;
    const person = typeof to === "object" && chosenKeys.includes(to.person) ? box.current.closest(".live-people")?.querySelector("[data-person=" + CSS.escape(to.person) + "]") : null;
    const found = person ? (person.querySelector<HTMLElement>(".person-details input") ?? person.querySelector<HTMLElement>("input,button")) : box.current.querySelector<HTMLElement>(to === "search" ? "input[type=search]" : "button:not(:disabled)");
    if (person || typeof to === "string") next.current = null;
    found?.focus();
  }, [open, disabled, chosenKeys]);
  const show = (on: boolean) => {
    next.current = on ? "search" : "button";
    setOpen(on);
  };
  if (!open)
    return (
      <div className="acts add-person" ref={box}>
        <Button size="sm" icon="plus" disabled={disabled} onClick={() => show(true)}>
          Add person
        </Button>
      </div>
    );
  const add = (party: Party) => {
    if (chosenKeys.includes(party.key)) return;
    next.current = { person: party.key };
    setOpen(false);
    onAdd(party);
  };
  return (
    <div className="add-person add-person-open" ref={box} onKeyDown={(event: KeyboardEvent) => event.key === "Escape" && show(false)}>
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
        <Button size="sm" onClick={() => show(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
