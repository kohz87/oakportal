"use client";

// The Undo and Redo buttons of step 3. Their titles show the keys; the keys themselves are handled in use-field-keys.ts.
import { Button } from "@/components/ui";

export function UndoRedoButtons({ canUndo, canRedo, onUndo, onRedo }: { canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void }) {
  return (
    <span className="acts">
      <Button size="sm" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
        Undo
      </Button>
      <Button size="sm" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}>
        Redo
      </Button>
    </span>
  );
}
