import type { ChangeEvent, DragEvent } from "react";
import { Icon } from "@/components/ui";

export interface VaultDropZoneProps {
  onFiles: (files: File[]) => void;
  disabled: boolean;
}

// Drop files here, or choose them. Accepts PDF, PNG, JPEG, DOCX and XLSX up to 25 MB each.
export function VaultDropZone({ onFiles, disabled }: VaultDropZoneProps) {
  function onChange(event: ChangeEvent<HTMLInputElement>) {
    onFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }
  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!disabled) onFiles(Array.from(event.dataTransfer.files));
  }
  return (
    <label className="drop" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
      <Icon name="upload" size={26} />
      <b>Drop files here, or choose files</b>
      <span className="mut">PDF, PNG, JPEG, Word (DOCX) or Excel (XLSX) · up to 25 MB each</span>
      <input
        type="file"
        multiple
        disabled={disabled}
        accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx,application/pdf,image/png,image/jpeg"
        className="sr-only"
        onChange={onChange}
      />
    </label>
  );
}
