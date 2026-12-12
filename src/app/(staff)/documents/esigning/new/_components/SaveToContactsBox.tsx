export interface SaveToContactsBoxProps {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  /** Why it is greyed, written beside the words while it is. */
  reason?: string;
}

// The "Save to Contacts" tick box beside a signer's email. It holds no state: the parent owns the ticked value.
export function SaveToContactsBox({ checked, disabled, onChange, reason }: SaveToContactsBoxProps) {
  return (
    <label className="row-center esg-save-contact">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      Save to Contacts
      {disabled && reason ? <span className="foot-note">{reason}</span> : null}
    </label>
  );
}
