"use client";

import { useEffect, useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { useToast } from "@/components/ui/useToast";
import { linkResponseRecordAction } from "../actions/link-response-record-action";
import { searchLinkContactsAction } from "../actions/search-link-contacts-action";
import { contactSearchView, type ContactSearch } from "./contact-search-view";
import { linkToasts } from "./link-toasts";

type Choice = { id: string; name: string };

export interface LinkResponseDialogProps {
  kind: "company" | "contact";
  formId: string;
  submissionId: string;
  current: Choice | null;
  /** The first companies by name, so the company list is not empty before anything is typed. */
  companyOptions?: readonly { value: string; label: string }[];
  open: boolean;
  onClose: () => void;
}

// Links a response to one company or contact. It only sets the link: the answers are not copied and the record is not changed.
// Remove link clears it. The company picker is the shared one; the contact is found by name or email as the person types.
export function LinkResponseDialog({ kind, formId, submissionId, current, companyOptions = [], open, onClose }: LinkResponseDialogProps) {
  const { toast } = useToast();
  const [chosen, setChosen] = useState<Choice | null>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<ContactSearch>({ text: "", rows: [], failed: false });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const noun = kind === "company" ? "company" : "contact";

  // Contacts are searched as the person types, after a short pause, and the late answer to an old text is dropped.
  useEffect(() => {
    if (kind !== "contact") return;
    const text = query.trim();
    if (!text) return;
    let stale = false;
    const answer = (rows: ContactSearch["rows"], failed: boolean) => {
      if (!stale) setSearch({ text, rows, failed });
    };
    const timer = setTimeout(() => {
      searchLinkContactsAction(text).then(
        (result) => answer(result.ok ? result.rows : [], !result.ok),
        () => answer([], true),
      );
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [kind, query]);

  async function save(id: string | null) {
    setPending(true);
    setError(null);
    const result = await linkResponseRecordAction(formId, submissionId, kind, id);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    for (const message of linkToasts(kind, id, result.intakeSkipped)) toast(message);
    onClose();
  }

  const canLink = chosen !== null && chosen.id !== current?.id;
  const { rows, note } = contactSearchView(search, query);
  // The current company is always an option, so the field can show its name.
  const options = current && !companyOptions.some((option) => option.value === current.id) ? [{ value: current.id, label: current.name }, ...companyOptions] : companyOptions;
  return (
    <Dialog open={open} onClose={onClose} label={"Link " + noun} keepWhenTyped>
      <h2>{"Link " + noun}</h2>
      <p>{"This only links the response. It doesn't change the " + noun + "'s details."}</p>
      {kind === "company" ? (
        <CompanyPicker
          name="companyId"
          aria-label="Company"
          selectOnFocus
          options={options}
          defaultValue={current?.id ?? ""}
          onChange={(value, label) => setChosen(value ? { id: value, name: label ?? "" } : null)}
        />
      ) : (
        <div className="stack">
          <Field label="Search contacts by name or email">
            <TextInput value={query} onChange={(event) => {
                setQuery(event.target.value);
                // A choice that is no longer on screen must not be linked.
                setChosen(null);
              }} />
          </Field>
          <div className="list">
            {rows.map((row) => (
              <div key={row.id} className="li">
                <span className="a">
                  <b>{row.name}</b>
                  {row.email ? <span>{row.email}</span> : null}
                </span>
                <Button type="button" size="sm" aria-label={"Choose " + row.name} aria-pressed={chosen?.id === row.id} onClick={() => setChosen({ id: row.id, name: row.name })}>
                  Choose
                </Button>
              </div>
            ))}
          </div>
          {note ? <p className="mut">{note}</p> : null}
          {chosen ? <p className="mut">{"Chosen: " + chosen.name}</p> : null}
        </div>
      )}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="acts">
        {current ? (
          <Button type="button" variant="ghost" disabled={pending} onClick={() => save(null)}>
            Remove link
          </Button>
        ) : null}
        <Button type="button" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="primary" disabled={!canLink || pending} onClick={() => chosen && save(chosen.id)}>
          Link
        </Button>
      </div>
    </Dialog>
  );
}
