import type { KeyboardEvent, PointerEvent } from "react";
import { Icon } from "@/components/ui";

export interface MoveGripProps {
  id: string;
  name: string;
  /** From useSectionDrag. */
  onHandle: { onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void };
  onStep: (by: -1 | 1) => void;
}

// The handle of a row that can be moved: dragged with the mouse, or the arrow keys on it.
export function MoveGrip({ id, name, onHandle, onStep }: MoveGripProps) {
  const step = (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    onStep(event.key === "ArrowUp" ? -1 : 1);
  };
  return (
    <button type="button" className="secs-grip" data-grip={id} aria-label={"Move " + name + ": up and down arrow keys"} title="Drag to move" onKeyDown={step} {...onHandle}>
      <Icon name="grip" size={16} />
    </button>
  );
}
