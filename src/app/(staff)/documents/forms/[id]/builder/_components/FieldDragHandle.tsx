import type { ButtonHTMLAttributes, KeyboardEvent } from "react";

export interface FieldDragHandleProps {
  /** The question's plain label, read out by a screen reader. */
  label: string;
  /** Where the question is now, from 0. */
  index: number;
  total: number;
  /** Search is on: the list cannot be reordered, so the handle is off. */
  disabled: boolean;
  onMove(delta: -1 | 1): void;
  /** Drag handlers the row also needs, spread onto the grip so a drag that starts on it works too. */
  draggableProps?: ButtonHTMLAttributes<HTMLButtonElement>;
}

// The grip that moves a question. Dragging works from the whole row; the grip gives the keyboard the same move (Up and Down arrows).
export function FieldDragHandle({ label, index, total, disabled, onMove, draggableProps }: FieldDragHandleProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowUp" && index > 0) {
      event.preventDefault();
      onMove(-1);
    } else if (event.key === "ArrowDown" && index < total - 1) {
      event.preventDefault();
      onMove(1);
    }
  };
  return (
    <button
      type="button"
      className="btn sm frm-grip"
      aria-label={"Move question " + label + ". Drag, or press Up or Down arrow."}
      title="Drag to move"
      disabled={disabled}
      onKeyDown={onKeyDown}
      {...draggableProps}
    >
      <svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true" focusable="false">
        <circle cx="3" cy="3" r="1.5" fill="currentColor" />
        <circle cx="9" cy="3" r="1.5" fill="currentColor" />
        <circle cx="3" cy="8" r="1.5" fill="currentColor" />
        <circle cx="9" cy="8" r="1.5" fill="currentColor" />
        <circle cx="3" cy="13" r="1.5" fill="currentColor" />
        <circle cx="9" cy="13" r="1.5" fill="currentColor" />
      </svg>
    </button>
  );
}
