"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useState, useTransition } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { DocumentSubCategory } from "@/generated/prisma/enums";
import { isCodeFileName } from "@/lib/labels/is-code-file-name";
import { searchVaultContactsAction } from "../../actions/search-vault-contacts-action";
import { updateVaultDocumentAction } from "../../actions/update-vault-document-action";
import { enumOptions } from "../../_lib/enum-options";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

export interface VaultDetailsFormProps {
  documentId: string;
  fileName: string;
  subCategory: string | null;
  contacts: { id: string; fullName: string }[];
  contactIds: string[];
  /** True when the list is cut at its cap, so a search is the way to the rest. */
  contactsCapped?: boolean;
  /** The document's company: the contacts offered and found by a search are that company's. Null lists everyone. */
  companyId?: string | null;
}

// The file details dialog (opened from the header "…"): the name, sub-category and linked contacts. It sends only
// those, so the category and company (corrected in the Extracted tab) are never touched from here.
export function VaultDetailsForm(props: VaultDetailsFormProps) {
  const { state, blocked, formProps } = useKeptForm(updateVaultDocumentAction, IDLE_VAULT_STATE);
  useSavedToast(state, "File details saved");
  const [options, setOptions] = useState(props.contacts);
  const [selected, setSelected] = useState(() => new Set(props.contactIds));
  const [term, setTerm] = useState("");
  const [searching, startSearch] = useTransition();
  const runSearch = () => {
    startSearch(async () => {
      const found = await searchVaultContactsAction(term, props.companyId ?? null);
      // Keep the ticked contacts in the list so a search never drops a link.
      const kept = props.contacts.filter((c) => selected.has(c.id) && !found.some((f) => f.id === c.id));
      setOptions([...found, ...kept]);
    });
  };
  const nameErrors = state.ok ? undefined : state.fieldErrors.name;
  const hidden = [...selected].filter((id) => !options.some((o) => o.id === id));
  return (
    <form {...formProps} className="stack vault-form">
      <input type="hidden" name="documentId" value={props.documentId} />
      <input type="hidden" name="contactIdsShown" value="1" />
      <Field label="File name">
        <TextInput name="name" defaultValue={props.fileName} required maxLength={255} aria-invalid={nameErrors ? true : undefined} />
        <FieldMessages name="name" messages={nameErrors} />
      </Field>
      {isCodeFileName(props.fileName) ? <p className="foot-note">Lists show this file by its category, company and date, because its own name is only a code.</p> : null}
      <Field label="Sub-category">
        <SelectInput name="subCategory" defaultValue={props.subCategory ?? ""} options={enumOptions(Object.values(DocumentSubCategory))} />
      </Field>
      <fieldset className="vault-contacts">
        <legend>Linked contacts</legend>
        <TextInput
          type="search"
          aria-label="Search contacts"
          data-no-discard=""
          placeholder="Type a name to search contacts"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              runSearch();
            }
          }}
        />
        {props.contactsCapped ? <p className="foot-note">Showing the first {options.length} contacts. Type a name and press Enter to find others.</p> : null}
        {searching ? <p className="foot-note">Searching...</p> : null}
        {props.companyId ? <p className="foot-note">Only the people linked to this company are listed.</p> : null}
        {options.length === 0 && !searching ? <p className="foot-note">No contacts found.</p> : null}
        {options.map((contact) => (
          <label key={contact.id} className="vault-contact-option">
            <input
              type="checkbox"
              name="contactIds"
              value={contact.id}
              checked={selected.has(contact.id)}
              onChange={(event) =>
                setSelected((prev) => {
                  const next = new Set(prev);
                  if (event.target.checked) next.add(contact.id);
                  else next.delete(contact.id);
                  return next;
                })
              }
            />
            <span title={contact.fullName}>{contact.fullName}</span>
          </label>
        ))}
        {hidden.map((id) => (
          <input key={id} type="hidden" name="contactIds" value={id} />
        ))}
      </fieldset>
      <Button type="submit" disabled={blocked}>
        Save details
      </Button>
      <VaultFormMessage state={state} shownKeys={["name"]} />
    </form>
  );
}
