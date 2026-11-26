"use client";

export interface ToggleRowProps {
  checked: boolean;
  label: string;
  detail?: string;
  onChange: (checked: boolean) => void;
}

// A checkbox row with a bold label and an optional line of detail, as in the mockup.
export function ToggleRow({ checked, label, detail, onChange }: ToggleRowProps) {
  return (
    <label className="tgl">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.currentTarget.checked)} />
      <span>
        <b>{label}</b>
        {detail ? <span>{detail}</span> : null}
      </span>
    </label>
  );
}
