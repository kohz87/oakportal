import { Button, Field, TextInput } from "@/components/ui";

export interface RestoreConfirmFieldsProps {
  value: string;
  onChange: (value: string) => void;
  canRestore: boolean;
  pending: boolean;
  onCancel: () => void;
  onRestore: () => void;
}

// The typed RESTORE confirmation and the red Restore button, which stays off until the preview has run and the word is typed.
export function RestoreConfirmFields({ value, onChange, canRestore, pending, onCancel, onRestore }: RestoreConfirmFieldsProps) {
  return (
    <>
      <Field label="Type RESTORE to confirm">
        <TextInput
          name="confirmRestore"
          placeholder="RESTORE"
          autoComplete="off"
          value={value}
          disabled={pending}
          onChange={(event) => onChange(event.target.value)}
        />
      </Field>
      <div className="acts">
        <Button onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button variant="danger" disabled={!canRestore || pending} onClick={onRestore}>
          {pending ? "Restoring" : "Restore"}
        </Button>
      </div>
    </>
  );
}
