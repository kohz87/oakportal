export interface ContactTiedValueProps {
  value: string | null;
  /** The company the value is kept for, when the contact has no general one. */
  company?: string;
}

// An email or phone in the Contacts list, saying which company it is kept for when it is not a general one.
export function ContactTiedValue({ value, company }: ContactTiedValueProps) {
  if (!value) return <>—</>;
  return (
    <>
      {value}
      {company ? <span className="mut">{" · " + company}</span> : null}
    </>
  );
}
