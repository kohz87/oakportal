"use client";

import { useState } from "react";
import { BulkBar, Button } from "@/components/ui";
import { MoveToBinDialog } from "./MoveToBinDialog";

export interface MoveToBinBarProps {
  kind: "template" | "section";
  /** The ticked rows. */
  items: readonly { id: string; name: string }[];
  onClear: () => void;
}

// The bar for ticked templates or sections: Move to recycle bin. Keep it mounted, so that its question stays open.
export function MoveToBinBar({ kind, items, onClear }: MoveToBinBarProps) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      {items.length > 0 ? (
        <BulkBar count={items.length} label={"Actions for the selected " + kind + "s"}>
          <Button size="sm" variant="danger" onClick={() => setAsking(true)}>
            Move to recycle bin
          </Button>
          <Button size="sm" variant="ghost" onClick={onClear}>
            Clear
          </Button>
        </BulkBar>
      ) : null}
      {asking && items.length > 0 ? <MoveToBinDialog kind={kind} items={items} onClose={() => setAsking(false)} onMoved={onClear} /> : null}
    </>
  );
}
