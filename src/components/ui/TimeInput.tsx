"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { formatTimeText } from "@/lib/time/format-time-text";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { timeOptions } from "./time-options";

export interface TimeInputProps {
  id?: string;
  required?: boolean;
  name?: string;
  /** The time as typed or picked ("2:30 pm"). Text that is not a time is kept as it was typed. */
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  disabled?: boolean;
}

const OPTIONS = timeOptions();

// A time of day: a text box (typing is free) and a clock button that opens a list of times every 15 minutes. Leaving the box writes a
// readable time as "2:30 pm". Escape and a click outside close the list; the arrow keys move through it and Enter picks.
export function TimeInput({ id, required, name, value, onChange, "aria-invalid": invalid, "aria-describedby": describedBy, disabled = false }: TimeInputProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  // Keeps the highlighted time in view, when the list opens and as the arrow keys move.
  useEffect(() => {
    if (open) document.getElementById(listId + "-" + active)?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, listId]);

  // The list opens at the time in the box, else at the start of the working day.
  const startAt = () => Math.max(0, OPTIONS.indexOf(OPTIONS.includes(value) ? value : "9:00 am"));

  const pick = (text: string) => {
    onChange({ target: { value: text } });
    setOpen(false);
  };

  const toggle = () => {
    if (!open) setActive(startAt());
    setOpen(!open);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setActive(startAt());
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => Math.min(OPTIONS.length - 1, Math.max(0, index + step)));
      return;
    }
    if (event.key === "Enter" && open) {
      event.preventDefault();
      const choice = OPTIONS[active];
      if (choice) pick(choice);
    }
  };

  const onBlur = () => {
    const written = formatTimeText(value);
    if (written !== value) onChange({ target: { value: written } });
  };

  return (
    <div
      className="time-input"
      ref={wrap}
      // Tabbing away closes the list.
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <input
        id={id}
        type="text"
        aria-required={required || undefined}
        name={name}
        value={value}
        placeholder="e.g. 2:30 pm"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-describedby={describedBy}
        aria-activedescendant={open ? listId + "-" + active : undefined}
        autoComplete="off"
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange({ target: { value: event.target.value } })}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        className="input time-input-text"
      />
      <button
        type="button"
        className="time-input-button"
        aria-label="Choose a time"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        // Keeps focus in the control, so the list is not closed and reopened by this click.
        onMouseDown={(event) => event.preventDefault()}
        onClick={toggle}
      >
        <Icon name="clock" size={18} />
      </button>
      {open ? (
        <ul id={listId} role="listbox" aria-label="Times" className="pop time-pop">
          {OPTIONS.map((option, index) => (
            <li
              key={option}
              id={listId + "-" + index}
              role="option"
              aria-selected={option === value}
              className={cx("time-option", index === active && "on")}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(option)}
            >
              {option}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
