"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";

export interface RemoveStageButtonProps {
  name: string;
  disabled: boolean;
  onConfirm: () => void;
}

// Remove on a draft stage: asks first, because the stage and any branch that points at it go straight away.
export function RemoveStageButton({ name, disabled, onConfirm }: RemoveStageButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="danger" disabled={disabled} onClick={() => setOpen(true)}>
        Remove
      </Button>
      <Dialog open={open} onClose={close} label="Remove stage">
        <h2>Remove stage</h2>
        <p className="foot-note">{"Remove " + name + " from this draft? Branches that point at it are dropped. Published versions are not affected."}</p>
        <div className="acts end">
          <Button onClick={close}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              close();
              onConfirm();
            }}
          >
            Remove stage
          </Button>
        </div>
      </Dialog>
    </>
  );
}
