import { Button } from "@/components/ui";
import { pickerBackVisible } from "./picker-back-visible";

export interface SharePointPickerBarProps {
  /** How many folders deep the person is (0 at the top). */
  depth: number;
  /** The folder shown, or null while it is loading or could not be read. */
  folderName: string | null;
  busy: boolean;
  onBack: () => void;
}

// The line above the picker's list: Back (whenever the person is inside a folder, also when that folder could not be read, so an error never strands them) and the folder's name.
export function SharePointPickerBar({ depth, folderName, busy, onBack }: SharePointPickerBarProps) {
  if (depth === 0 && folderName === null) return null;
  return (
    <div className="acts">
      {pickerBackVisible(depth) ? (
        <Button size="sm" disabled={busy} onClick={onBack}>
          Back
        </Button>
      ) : null}
      {folderName !== null ? <span className="mono">{folderName}</span> : null}
    </div>
  );
}
