"use client";

import { useState, type FormEvent } from "react";
import { Button, Dialog, DiscardChangesDialog, SearchField, TextInput, TogglePill } from "@/components/ui";
import { nameFromEmail } from "@/lib/labels/name-from-email";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { ccEmailProblem } from "../_lib/cc-email-problem";
import { ContactResults } from "./ContactResults";
import { OrDivider } from "./OrDivider";
import { StagedCcList } from "./StagedCcList";
import { useContactSearch } from "./use-contact-search";

type Person = { name: string; email: string };

export interface AddCcBodyProps {
  copyTo: WizardCopyRecipient[];
  canSetAlwaysCc: boolean;
  saving: boolean;
  onDone: (people: Person[], always: boolean) => Promise<void>;
  onClose: () => void;
}

// The open Add to CC dialog: search Contacts, or type an address; the people picked stay listed here until Done. Nothing reaches the envelope
// before Done, so Cancel (or closing, after a question) leaves it as it was. Done also adds a good address still in the box.
export function AddCcBody({ copyTo, canSetAlwaysCc, saving, onDone, onClose }: AddCcBodyProps) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Person[]>([]);
  const [always, setAlways] = useState(false);
  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const search = useContactSearch(query);
  const busy = finishing || saving;
  // Picking writes nothing, so only Done's own save holds the Add buttons.
  const locked = finishing;
  const taken = [...copyTo, ...picked].map((person) => person.email);

  function pick(person: Person) {
    setPicked((list) => (list.some((item) => item.email.toLowerCase() === person.email.toLowerCase()) ? list : [...list, person]));
  }

  // Stages the address in the box; false when it is refused, with the reason under the box.
  function stageBoxed(): boolean {
    const found = ccEmailProblem(email, taken);
    setProblem(found);
    if (found) return false;
    const address = email.trim();
    pick({ name: nameFromEmail(address), email: address });
    setEmail("");
    return true;
  }

  function addTyped(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    stageBoxed();
  }

  async function done() {
    if (busy) return;
    const boxed = email.trim() !== "";
    if (boxed && ccEmailProblem(email, taken)) return setProblem(ccEmailProblem(email, taken));
    const address = email.trim();
    const people = boxed ? [...picked, { name: nameFromEmail(address), email: address }] : picked;
    if (people.length === 0) return onClose();
    setFinishing(true);
    try {
      await onDone(people, always && canSetAlwaysCc);
    } finally {
      setFinishing(false);
    }
    onClose();
  }

  // Cancel, the X, Escape and a click outside: ask first when something would be thrown away.
  function close() {
    if (finishing) return;
    if (picked.length === 0 && email.trim() === "") return onClose();
    setAsking(true);
  }

  const content = (
    <div className="stack">
      <h2>Add to CC</h2>
      <p className="foot-note esg-dlg-sub">Recipients receive signed documents, not a signing link.</p>
      <p className="esg-lbl" id="cc-search-label">Search existing contacts</p>
      <div role="group" aria-labelledby="cc-search-label">
        <SearchField placeholder="Search by name or email" value={query} onChange={setQuery} />
      </div>
      <ContactResults search={search} copyTo={copyTo} picked={picked} locked={locked} onPick={pick} />
      <OrDivider />
      <label className="esg-lbl" htmlFor="cc-email">
        Add by email address
      </label>
      <form className="esg-inline esg-add-line" noValidate onSubmit={addTyped}>
        <TextInput
          type="email"
          id="cc-email"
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
      <StagedCcList people={picked} onRemove={(address) => setPicked((list) => list.filter((item) => item.email !== address))} />
      <hr className="esg-rule" />
      <div className="tgl">
        <TogglePill
          label={<b>Always CC these recipients</b>}
          description={canSetAlwaysCc ? "Automatically include them in every new envelope." : "Only people who can change workspace settings can set this."}
          checked={always && canSetAlwaysCc}
          disabled={!canSetAlwaysCc || busy}
          onChange={setAlways}
        />
      </div>
      <hr className="esg-rule" />
      <div className="acts esg-dlg-acts">
        <Button disabled={finishing} onClick={close}>
          Cancel
        </Button>
        <Button variant="primary" disabled={busy} onClick={() => void done()}>
          {finishing ? "Saving…" : "Done"}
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
