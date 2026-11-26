import type { ReactNode } from "react";

export interface ToolbarButtonProps {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

// One toolbar command. Active state is shown with aria-pressed, which the stylesheet turns into the dark pill.
export function ToolbarButton({ label, onClick, active = false, disabled = false, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className="btn sm"
      aria-label={label}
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
