import { TogglePill } from "@/components/ui";

export interface SwitchFieldProps {
  name: string;
  label: string;
  checked: boolean;
}

// One on/off switch of a connector form. Off sends nothing, so the form reader turns a missing value into false.
export function SwitchField({ name, label, checked }: SwitchFieldProps) {
  return (
    <div className="tgl">
      <TogglePill name={name} label={label} defaultChecked={checked} />
    </div>
  );
}
