"use client";

// The Undo and Redo buttons of step 3, with Stop (stop placing) where asked for. Their titles show the keys; the keys themselves are handled in use-field-keys.ts.
import { Button } from "@/components/ui";

export interface UndoRedoButtonsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  // Stop placing: disarms the field tool. Marked unavailable while none is armed, but it keeps keyboard focus.
  stop?: { armed: boolean; onStop: () => void };
}

export function UndoRedoButtons({ canUndo, canRedo, onUndo, onRedo, stop }: UndoRedoButtonsProps) {
  return (
    <span className="acts">
      <Button size="sm" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
        Undo
      </Button>
      <Button size="sm" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}>
        Redo
      </Button>
      {stop ? (
        <Button size="sm" title="Stop placing (Esc)" aria-disabled={!stop.armed} onClick={stop.armed ? stop.onStop : undefined}>
          Stop
        </Button>
      ) : null}
    </span>
  );
}
