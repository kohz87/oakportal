import type { ReactNode } from "react";

export interface ToolbarButtonProps {
  label: string;
  // Spoken name when it must differ from the tooltip (it must contain the visible text, e.g. "1. List").
  name?: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

// One toolbar command. Active state is shown with aria-pressed, which the stylesheet turns into the dark pill.
export function ToolbarButton({ label, name, onClick, active = false, disabled = false, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className="btn sm"
      aria-label={name ?? label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
