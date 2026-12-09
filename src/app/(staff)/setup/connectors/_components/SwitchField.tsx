export interface SwitchFieldProps {
  name: string;
  label: string;
  checked: boolean;
}

// One on/off tick box of a connector form. Unticked sends nothing, so the form reader turns a missing value into false.
export function SwitchField({ name, label, checked }: SwitchFieldProps) {
  return (
    <label className="tgl">
      <input type="checkbox" name={name} defaultChecked={checked} />
      <span>{label}</span>
    </label>
  );
}
