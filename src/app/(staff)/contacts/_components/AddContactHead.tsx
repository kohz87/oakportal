"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink, PageHead } from "@/components/ui";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { ResponseContact } from "@/server/contacts/from-response/response-contact";
import { ContactResponsePicker } from "./ContactResponsePicker";

export interface AddContactHeadProps {
  /** Whether this person may fill in a contact from a form submission. */
  canFill: boolean;
  /** Whether the submission is linked to the contact once it is made. */
  canLink: boolean;
  filled: ResponseContact | null;
  /** Why the submission in the address was not used. */
  problem?: string;
}

// The head of Add contact: "Fill from a form submission" opens the list of them, and once one is chosen a line says where the page was filled in from, and what else is saved or was not taken.
export function AddContactHead({ canFill, canLink, filled, problem }: AddContactHeadProps) {
  const [open, setOpen] = useState(false);
  const extras = filled ? [["Other name", filled.extras.alias], ["Date of birth", filled.extras.dateOfBirth && dateText(filled.extras.dateOfBirth)], ["Gender", filled.extras.gender && humanizeEnum(filled.extras.gender)], ["Address", filled.extras.fullAddress]].filter(([, value]) => value) : [];
  return (
    <>
      <PageHead
        back="/contacts"
        breadcrumb={<Link href="/contacts">Contacts</Link>}
        title="Add contact"
        subtitle="An individual (director, shareholder) or a corporate (company, organisation)"
        actions={
          canFill ? (
            <Button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
              {filled ? "Choose another submission" : "Fill from a form submission"}
            </Button>
          ) : null
        }
      />
      {open ? <ContactResponsePicker onClose={() => setOpen(false)} /> : null}
      {problem ? (
        <p className="contact-filled" role="status">
          <span>{problem}</span>
        </p>
      ) : null}
      {filled ? (
        <div className="contact-filled" role="status">
          <span>
            Filled in from <b>{filled.from}</b>, {filled.formTitle}, {dateText(filled.submittedAt)}.{canLink ? " The submission is linked to the contact when you create it." : ""}
            {extras.length > 0 ? <span className="contact-filled-more">{"Also saved: " + extras.map(([name, value]) => name + ": " + value).join("; ") + "."}</span> : null}
            {filled.notTaken.length > 0 ? <span className="contact-filled-more">{"Not taken over: " + filled.notTaken.join("; ") + "."}</span> : null}
          </span>
          <ButtonLink size="sm" href="/contacts/new">
            Clear
          </ButtonLink>
        </div>
      ) : null}
    </>
  );
}
