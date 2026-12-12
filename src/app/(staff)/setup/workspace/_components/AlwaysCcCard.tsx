"use client";

import { useState, type FormEvent } from "react";
import { Button, Card, Field, ListRow, TextInput, useToast } from "@/components/ui";
import { saveAlwaysCcAction } from "../actions/save-always-cc-action";

const MOST_ADDRESSES = 10;

// The addresses that start every new envelope in CC. Each add or remove saves at once; a failed save keeps the list as it was.
export function AlwaysCcCard({ emails }: { emails: string[] }) {
  const { toast } = useToast();
  const [list, setList] = useState(emails);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const full = list.length >= MOST_ADDRESSES;

  // Saves the whole list; on success the list and a toast follow, on failure the list stays and the message shows.
  async function save(next: string[]): Promise<boolean> {
    setSaving(true);
    setError("");
    const result = await saveAlwaysCcAction(next).catch(() => null);
    setSaving(false);
    if (!result) {
      setError("The list could not be saved. Check your connection and try again.");
      return false;
    }
    if (!result.ok) {
      setError(Object.values(result.fieldErrors).flat()[0] ?? result.error);
      return false;
    }
    setList(result.emails);
    toast("Settings saved");
    return true;
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = draft.trim();
    if (email === "" || saving || full) return;
    if (list.some((item) => item.toLowerCase() === email.toLowerCase())) {
      setError("That address is already on the list.");
      return;
    }
    if (await save([...list, email])) setDraft("");
  }

  return (
    <Card title="Always send a copy to" subtitle="New envelopes start with these people in CC. Envelopes already made do not change.">
      {list.length === 0 ? <p className="foot-note">No addresses yet.</p> : null}
      <div className="stack">
        {list.map((email) => (
          <ListRow
            key={email}
            boxed
            title={email}
            right={
              <Button size="sm" disabled={saving} aria-label={"Remove " + email} onClick={() => save(list.filter((item) => item !== email))}>
                Remove
              </Button>
            }
          />
        ))}
      </div>
      <form className="row-center esg-form-end" onSubmit={add} noValidate>
        <Field label="Email address">
          <TextInput
            type="email"
            name="alwaysCcEmail"
            value={draft}
            disabled={full}
            maxLength={254}
            autoComplete="off"
            onChange={(event) => {
              setDraft(event.target.value);
              setError("");
            }}
          />
        </Field>
        <Button type="submit" disabled={full || saving || draft.trim() === ""}>
          Add
        </Button>
      </form>
      {full ? <p className="foot-note">Ten addresses is the most.</p> : null}
      <p className="form-error" role="alert">{error}</p>
    </Card>
  );
}
