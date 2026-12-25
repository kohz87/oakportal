"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CompanyPicker, type CompanyPickerChoice } from "@/app/(staff)/_shared/CompanyPicker";
import { ContactSearchPicker, type ContactPick } from "@/app/(staff)/_shared/ContactSearchPicker";
import { Button, Dialog, Field, MoreMenu } from "@/components/ui";
import { linkRecordAction } from "../actions/link-record-action";

export interface IntakeLinkRecordProps {
  proposalId: string;
  company: ContactPick | null;
  contact: ContactPick | null;
  /** The first companies by name; typing finds the rest. Null when the person may not read companies. */
  companies: readonly CompanyPickerChoice[] | null;
  /** Whether the person may read contacts; without that there is no contact search, as it would find nobody. */
  canSearchContacts: boolean;
}

// The item card's "…" menu: Link to a record opens a dialog that links the item to a company and a contact, with the searching pickers the other pages
// use. The records go to the server by their ids, never by name: two people can have one name.
export function IntakeLinkRecord({ proposalId, company, contact, companies, canSearchContacts }: IntakeLinkRecordProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState(company?.id ?? "");
  const [picked, setPicked] = useState<ContactPick | null>(null);
  const start = () => {
    setCompanyId(company?.id ?? "");
    setPicked(null);
    setError(null);
    setOpen(true);
  };

  async function save(link: { companyId?: string | null; contactId?: string | null }) {
    setPending(true);
    setError(null);
    const result = await linkRecordAction(proposalId, link);
    setPending(false);
    if (!result.ok) return setError(result.error);
    setOpen(false);
    router.refresh();
  }

  const link = {
    ...(companyId === (company?.id ?? "") ? {} : { companyId: companyId || null }),
    ...(picked === null || picked.id === contact?.id ? {} : { contactId: picked.id }),
  };
  // The linked company is always an option, so the box can show its name.
  const options = company && !companies?.some((option) => option.value === company.id) ? [{ value: company.id, label: company.name }, ...(companies ?? [])] : (companies ?? []);
  return (
    <>
      <MoreMenu label="More actions for this item">
        {(closeMenu) => (
          <button type="button" onClick={() => { closeMenu(); start(); }}>Link to a record</button>
        )}
      </MoreMenu>
      <Dialog open={open} onClose={() => setOpen(false)} label="Link to a record" keepWhenTyped>
        <h2>Link to a record</h2>
        {companies ? (
          <Field label="Company">
            <CompanyPicker name="companyId" selectOnFocus emptyLabel="No company" placeholder="Search companies" options={options} defaultValue={company?.id ?? ""} onChange={setCompanyId} />
          </Field>
        ) : null}
        {contact ? <p className="mut">{"Linked contact: " + contact.name}</p> : null}
        {canSearchContacts ? <ContactSearchPicker chosen={picked} onChoose={setPicked} /> : null}
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="acts">
          {contact ? (
            <Button type="button" variant="ghost" disabled={pending} onClick={() => save({ contactId: null })}>
              Remove contact link
            </Button>
          ) : null}
          <Button type="button" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="button" variant="primary" disabled={pending || Object.keys(link).length === 0} onClick={() => save(link)}>
            Link
          </Button>
        </div>
      </Dialog>
    </>
  );
}
