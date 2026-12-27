"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import { NEW_PERSON } from "@/lib/templates/party/new-person-mark";
import { newSignatureId } from "@/lib/templates/signatures/new-signature-id";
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
  /** Whether somebody found in the contacts is in the list under another key. */
  isListed?: (party: Party) => boolean;
  /** Somebody who is on no record may be typed here too. */
  canType?: boolean;
  disabled?: boolean;
  onAdd: (party: Party) => void;
}

// Puts anybody into a list of people of one document: somebody of the company with another post, anybody in the contacts, or (canType) somebody new by name. Neither the company's record nor the contact is changed.
export function AddPerson({ title, name: list, others, chosenKeys, isListed, canType = false, disabled = false, onAdd }: AddPersonProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const box = useRef<HTMLDivElement>(null);
  // Where the keyboard goes next: to the search once this is open, to the button again after Cancel, and to whoever was added (their first box, else their switch) as soon as they are in the list.
  const next = useRef<"search" | "button" | { person: string } | null>(null);
  useEffect(() => {
    const to = next.current;
    if (to === null || !box.current) return;
    const person = typeof to === "object" && chosenKeys.includes(to.person) ? box.current.closest(".live-people")?.querySelector("[data-person=" + CSS.escape(to.person) + "]") : null;
    const found = person ? (person.querySelector<HTMLElement>(".person-details input") ?? person.querySelector<HTMLElement>("input")) : box.current.querySelector<HTMLElement>(to === "search" ? "input[type=search]" : "button:not(:disabled)");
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
  const taken = (party: Party) => chosenKeys.includes(party.key) || isListed?.(party) === true;
  const add = (party: Party) => {
    if (taken(party)) return;
    next.current = { person: party.key };
    setOpen(false);
    setName("");
    onAdd(party);
  };
  return (
    <div className="add-person add-person-open" ref={box} onKeyDown={(event: KeyboardEvent) => event.key === "Escape" && show(false)}>
      {others.length > 0 ? (
        <>
          <b>On the company’s record</b>
          <PartySourceList parties={[...others]} chosenKeys={[]} single={false} name={list + "-company"} label={"Add to " + title + " from the company’s record"} onToggle={add} />
        </>
      ) : null}
      <b>In the contacts</b>
      <PartyContactSearch chosenKeys={[...chosenKeys]} single={false} name={list + "-contacts"} label={"Add to " + title + " from the contacts"} taken={taken} onToggle={add} />
      {canType ? (
        <>
          <b>Somebody new</b>
          <form
            className="add-person-new"
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const typed = name.trim();
              if (typed) add({ key: NEW_PERSON + newSignatureId(), name: typed, roles: [], sources: [], corporate: false });
            }}
          >
            <TextInput name={list + "-new"} aria-label="Name of somebody new" placeholder="Their full name" value={name} maxLength={200} autoComplete="off" onChange={(event) => setName(event.target.value)} />
            <Button type="submit" size="sm" disabled={name.trim() === ""}>
              Add
            </Button>
          </form>
        </>
      ) : null}
      <p className="sub">Only for this document. The company’s record and the contact stay as they are.</p>
      <div className="acts">
        <Button size="sm" onClick={() => show(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
