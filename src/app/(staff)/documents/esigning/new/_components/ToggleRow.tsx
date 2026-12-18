"use client";

import { TogglePill } from "@/components/ui";

export interface ToggleRowProps {
  checked: boolean;
  label: string;
  detail?: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

// A setting row with a toggle pill: a bold label and an optional line of detail, as in the mockup.
export function ToggleRow({ checked, label, detail, disabled, onChange }: ToggleRowProps) {
  return (
    <div className="tgl">
      <TogglePill label={<b>{label}</b>} description={detail} checked={checked} disabled={disabled} onChange={onChange} />
    </div>
  );
}
