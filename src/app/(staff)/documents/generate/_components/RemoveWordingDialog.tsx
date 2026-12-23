import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export interface RemoveWordingDialogProps {
  /** The documents whose wording would go, by name; empty while nothing is asked. */
  names: readonly string[];
  onConfirm: () => void;
  onCancel: () => void;
}

// Asked before a template or a company with somebody's own wording is taken out of the batch.
export function RemoveWordingDialog({ names, onConfirm, onCancel }: RemoveWordingDialogProps) {
  return (
    <ConfirmDialog open={names.length > 0} title="Take it out of the batch?" confirmLabel="Take it out" danger onConfirm={onConfirm} onCancel={onCancel}>
      <p>What you wrote or formatted yourself in these documents is lost:</p>
      <ul>
        {names.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </ConfirmDialog>
  );
}
