import { Button } from "@/components/ui";

export interface SettingsSaveRowProps {
  pending: boolean;
  /** Whether the card has changes to save. */
  dirty: boolean;
  error: string | null;
  onSave(): void;
  onReset(): void;
}

// The save and discard buttons at the foot of a settings card, with the error from the last save.
export function SettingsSaveRow({ pending, dirty, error, onSave, onReset }: SettingsSaveRowProps) {
  return (
    <div className="row-center">
      <Button variant="primary" disabled={pending || !dirty} onClick={onSave}>
        Save changes
      </Button>
      <Button disabled={pending || !dirty} onClick={onReset}>
        Discard
      </Button>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
