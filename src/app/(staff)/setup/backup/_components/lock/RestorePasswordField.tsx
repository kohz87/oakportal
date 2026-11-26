import { Field, TextInput } from "@/components/ui";

export interface RestorePasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
}

// The password box on the restore preview. Asked for only when the chosen backup is locked.
export function RestorePasswordField({ value, onChange }: RestorePasswordFieldProps) {
  return (
    <Field label="Backup password (locked backups only)">
      <TextInput
        name="password"
        type="password"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}
