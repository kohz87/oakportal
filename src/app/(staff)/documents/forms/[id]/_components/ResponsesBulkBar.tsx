"use client";

import { BulkBar } from "@/components/ui/BulkBar";
import { Button } from "@/components/ui/Button";

// The bar that appears when rows are ticked: how many, then export, delete and clear. The export and delete dialogs are opened by the parent.
export function ResponsesBulkBar({
  count,
  onExport,
  onDelete,
  onClear,
  canDelete,
}: {
  count: number;
  onExport: () => void;
  onDelete: () => void;
  onClear: () => void;
  canDelete: boolean;
}) {
  return (
    <BulkBar count={count} label="selected">
      <Button onClick={onExport}>Export selected</Button>
      {canDelete ? (
        <Button variant="danger" onClick={onDelete}>
          Delete selected
        </Button>
      ) : null}
      <Button variant="ghost" onClick={onClear}>
        Clear selection
      </Button>
    </BulkBar>
  );
}
