"use client";

import { useId, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./cx";

export interface TogglePillProps {
  label: ReactNode;
  /** Controlled state. Leave it out and use defaultChecked for a switch the form holds itself. */
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  /** A muted second line under the label, linked to the switch with aria-describedby. */
  description?: ReactNode;
  disabled?: boolean;
  /** Form field name: the checkbox posts itself while on. */
  name?: string;
  /** What is posted; without it the browser posts "on". */
  value?: string;
  id?: string;
  className?: string;
  title?: string;
  /** Keeps the label for screen readers only, e.g. a switch in a row that already names the thing. */
  hideLabel?: boolean;
  /** Names the switch instead of the label text. */
  "aria-label"?: string;
}

// An on/off switch with a label, for a setting or option. Use it for a setting only, never to pick rows from a list. It is a real
// checkbox drawn as a pill, so forms post, reset and report changes as before. Space and Enter toggle it; styles are in controls.css.
export function TogglePill({ label, checked, defaultChecked, onChange, description, disabled = false, name, value, id, className, title, hideLabel = false, "aria-label": ariaLabel }: TogglePillProps) {
  const labelId = useId();
  const descId = useId();
  const toggleOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    event.currentTarget.click();
  };
  return (
    <label className={cx("tpill", hideLabel && "bare", className)} title={title}>
      <input
        type="checkbox"
        role="switch"
        className="tpill-input"
        id={id}
        name={name}
        value={value}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : labelId}
        aria-describedby={description ? descId : undefined}
        {...(checked === undefined ? { defaultChecked } : { checked, readOnly: !onChange })}
        disabled={disabled}
        onChange={onChange ? (event) => onChange(event.target.checked) : undefined}
        onKeyDown={toggleOnEnter}
      />
      <span className="tpill-track" aria-hidden="true">
        <span className="tpill-knob" />
      </span>
      <span className="tpill-text">
        <span className={cx("tpill-label", hideLabel && "sr-only")} id={labelId}>
          {label}
        </span>
        {description ? (
          <span className="mut" id={descId}>
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}
