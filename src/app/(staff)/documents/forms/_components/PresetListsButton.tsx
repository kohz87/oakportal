"use client";

import { useState } from "react";
import { Button, Dialog, ListRow } from "@/components/ui";

export interface PresetListSummary {
  id: string;
  name: string;
  optionCount: number;
}

// Header "Preset lists": a dialog with the reusable option lists for dropdowns and choices.
export function PresetListsButton({ presets }: { presets: PresetListSummary[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Preset lists</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Preset lists">
        <h2>Preset lists</h2>
        <p className="mut">Reusable option lists for dropdowns and choices.</p>
        <div className="list">
          {presets.length === 0 ? <p className="mut">None yet</p> : null}
          {presets.map((preset) => (
            <ListRow key={preset.id} title={preset.name} subtitle={preset.optionCount + " options"} />
          ))}
        </div>
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
