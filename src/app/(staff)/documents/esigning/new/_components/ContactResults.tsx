import { Button } from "@/components/ui";
import { ccEmailProblem } from "../_lib/cc-email-problem";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import type { useContactSearch } from "./use-contact-search";

export interface ContactResultsProps {
  search: ReturnType<typeof useContactSearch>;
  /** The people already in CC on this envelope. */
  copyTo: WizardCopyRecipient[];
  /** The people staged in the dialog, not yet added to the envelope. */
  picked: { name: string; email: string }[];
  /** Done is saving: the Add buttons wait for it. */
  locked: boolean;
  onPick: (person: { name: string; email: string }) => void;
}

// The results under the contact search: the hint, the loading and failure lines, and one row per contact with its Add button.
// A contact already in CC or staged shows Added; one with no usable email cannot be added.
export function ContactResults({ search, copyTo, picked, locked, onPick }: ContactResultsProps) {
  if (search.status === "idle") return <p className="foot-note">Enter at least 2 characters to search.</p>;
  if (search.status === "loading") return <p className="foot-note" role="status">Loading contacts…</p>;
  if (search.status === "failed") return <p className="form-error" role="alert">{search.problem}</p>;
  if (search.contacts.length === 0) return <p className="foot-note">No contact matches.</p>;
  const taken = [...copyTo, ...picked].map((person) => person.email.toLowerCase());
  return (
    <div className="list">
      {search.contacts.map((contact) => {
        const unusable = contact.email !== "" && ccEmailProblem(contact.email, []) !== null;
        const added = contact.email !== "" && taken.includes(contact.email.toLowerCase());
        return (
          <div className="li" key={contact.key}>
            <span className="a">
              <b>{contact.name}</b>
              <span>{contact.email ? contact.email + (unusable ? " · not a valid email address" : "") : "No email on record"}</span>
            </span>
            {added ? (
              <Button size="sm" disabled>
                Added
              </Button>
            ) : (
              <Button
                size="sm"
                aria-label={"Add " + contact.name + " to CC"}
                disabled={!contact.email || unusable || locked}
                onClick={() => onPick({ name: contact.name, email: contact.email })}
              >
                Add
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
