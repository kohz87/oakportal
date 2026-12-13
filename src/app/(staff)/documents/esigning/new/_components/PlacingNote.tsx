"use client";

// Says which field the next click places, and for whom, with a Stop button. Shows nothing when no tool is armed.
import { Button } from "@/components/ui";
import { fieldPresetFor } from "../_lib/field-preset-for";
import type { FieldKind } from "../_lib/wizard-types";

export function PlacingNote({ tool, signerName, onStop }: { tool: FieldKind | null; signerName: string | null; onStop: () => void }) {
  if (tool === null || signerName === null) return null;
  return (
    <p className="esg-placing" role="status">
      Placing: <b>{`${fieldPresetFor(tool).label} for ${signerName}`}</b>
      <Button size="sm" onClick={onStop}>
        Stop
      </Button>
    </p>
  );
}
