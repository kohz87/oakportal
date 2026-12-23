import { useId } from "react";

export interface DateInputTodayProps {
  /** The id of the element that holds the field's name. */
  labelId?: string;
  /** The field's name, when no element holds it. */
  label?: string;
  onPress: () => void;
}

// The date box's Today button, read out as "Today" and the field's name. Its frame spans the box and takes no presses itself: it lets
// the styles leave the button out of a box too narrow for the date and the button side by side (controls.css).
export function DateInputToday({ labelId, label, onPress }: DateInputTodayProps) {
  const id = useId();
  return (
    <span className="date-input-side">
      <button
        type="button"
        id={id}
        className="date-input-today"
        aria-labelledby={labelId ? id + " " + labelId : undefined}
        aria-label={!labelId && label ? "Today, " + label : undefined}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onPress}
      >
        Today
      </button>
    </span>
  );
}
