"use client";

import { useState, type FormEvent } from "react";
import { Button, Dialog, DiscardChangesDialog, SearchField, TextInput, TogglePill } from "@/components/ui";
import { nameFromEmail } from "@/lib/labels/name-from-email";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { ccEmailProblem } from "../_lib/cc-email-problem";
import { useContactSearch } from "./use-contact-search";

export interface AddCcBodyProps {
  copyTo: WizardCopyRecipient[];
  canSetAlwaysCc: boolean;
  saving: boolean;
  /** Why the last Always CC save was refused; null when it was not. */
  error: string | null;
  onAdd: (person: { name: string; email: string }, always: boolean) => void;
  onClose: () => void;
}

// The open Add to CC dialog: a Contacts search, a typed email, and the Always CC switch for both. It stays open after an Add.
// Closing it any way adds a good address still in the box, and asks before dropping one that is not.
export function AddCcBody({ copyTo, canSetAlwaysCc, saving, error, onAdd, onClose }: AddCcBodyProps) {
  const [query, setQuery] = useState("");
  const [always, setAlways] = useState(false);
  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  // A refusal from before this opening is not about anyone added here.
  const [askedAlways, setAskedAlways] = useState(false);
  const [asking, setAsking] = useState(false);
  const search = useContactSearch(query);
  // While an Always CC save runs with the tick on, both kinds of Add wait for it.
  const locked = saving && always;

  const onCc = (address: string) => copyTo.some((copy) => copy.email.toLowerCase() === address.toLowerCase());

  function add(person: { name: string; email: string }) {
    onAdd(person, always);
    setAdded(person.email);
    if (always) setAskedAlways(true);
  }

  // Adds the address in the box; false when it is refused, with the reason under the box.
  function addBoxed(): boolean {
    const found = ccEmailProblem(email, copyTo.map((copy) => copy.email));
    setProblem(found);
    if (found) return false;
    const address = email.trim();
    add({ name: nameFromEmail(address), email: address });
    setEmail("");
    return true;
  }

  function addTyped(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    addBoxed();
  }

  // An address typed and not yet added is added, not thrown away.
  function done() {
    if (email.trim() !== "" && !addBoxed()) return;
    onClose();
  }

  // Escape, the X and a click outside.
  function close() {
    if (email.trim() === "") return onClose();
    if (ccEmailProblem(email, copyTo.map((copy) => copy.email))) return setAsking(true);
    // As for Done, which is off while the tick is on and a save runs.
    if (!locked) done();
  }

  const content = (
    <div className="stack">
      <h2>Add to CC</h2>
      <p className="foot-note">They get the signed documents, not a signing link.</p>
      {canSetAlwaysCc ? (
        <TogglePill label="Always CC the people I add here" checked={always} onChange={setAlways} />
      ) : null}
      <SearchField placeholder="Search contacts by name or email" value={query} onChange={setQuery} />
      {search.status === "idle" ? <p className="foot-note">Type at least 2 characters of a name or email.</p> : null}
      {search.status === "loading" ? <p className="foot-note" role="status">Loading contacts…</p> : null}
      {search.status === "failed" ? <p className="form-error" role="alert">{search.problem}</p> : null}
      {search.status === "done" && search.contacts.length === 0 ? <p className="foot-note">No contact matches.</p> : null}
      {search.status === "done" && search.contacts.length > 0 ? (
        <div className="list">
          {search.contacts.map((contact) => {
            const unusable = contact.email !== "" && ccEmailProblem(contact.email, []) !== null;
            return (
              <div className="li" key={contact.key}>
                <span className="a">
                  <b>{contact.name}</b>
                  <span>{contact.email ? contact.email + (unusable ? " · not a valid email address" : "") : "No email on record"}</span>
                </span>
                {onCc(contact.email) ? (
                  <Button size="sm" disabled>
                    Added
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    aria-label={"Add " + contact.name + " to CC"}
                    disabled={!contact.email || unusable || locked}
                    onClick={() => add({ name: contact.name, email: contact.email })}
                  >
                    Add
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
      <form className="esg-inline esg-add-line" noValidate onSubmit={addTyped}>
        <TextInput
          type="email"
          aria-label="CC email address"
          placeholder="name@example.com"
          value={email}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? "cc-email-problem" : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            setProblem(null);
          }}
        />
        <Button type="submit" disabled={locked}>
          Add
        </Button>
      </form>
      {problem ? (
        <p id="cc-email-problem" className="form-error" role="alert">
          {problem}
        </p>
      ) : null}
      {added ? (
        <p className="foot-note" role="status">
          {"Added " + added}
        </p>
      ) : null}
      {askedAlways && error ? (
        <p className="form-error" role="alert">
          {"Not set to Always CC: " + error}
        </p>
      ) : null}
      <div>
        <Button variant="primary" disabled={locked && email.trim() !== ""} onClick={done}>
          Done
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <Dialog open onClose={close} label="Add to CC" keepWhenTyped>
        {content}
      </Dialog>
      <DiscardChangesDialog open={asking} onKeep={() => setAsking(false)} onDiscard={onClose} />
    </>
  );
}
