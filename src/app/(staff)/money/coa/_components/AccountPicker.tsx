"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/components/ui/cx";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { useFieldLabelId } from "@/components/ui/use-field-label-id";
import { matchAccountOptions, type AccountPickerOption } from "../_lib/match-account-options";

export interface AccountPickerProps {
  /** The form field the chosen account id goes into. */
  name: string;
  options: readonly AccountPickerOption[];
  required?: boolean;
  invalid?: boolean;
}

// A type-ahead account picker: type part of a code or name and the list narrows; the chosen account's label stays in the box.
// The id travels in a hidden field named name. The same look as the company picker (cpick).
export function AccountPicker({ name, options, required, invalid }: AccountPickerProps) {
  const id = useId();
  const labelId = useFieldLabelId();
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState("");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(0);
  const labelOf = (value: string) => options.find((option) => option.value === value)?.label ?? "";
  const shown = matchAccountOptions(options, typed ? text : "");
  useEffect(() => {
    input.current?.setCustomValidity(required && chosen === "" ? "Choose an account" : "");
  }, [required, chosen]);
  const choose = (option: AccountPickerOption) => {
    setChosen(option.value);
    setText(option.label);
    setOpen(false);
    setTyped(false);
    if (input.current) markDialogDirty(input.current);
  };
  const close = () => {
    setOpen(false);
    setTyped(false);
    setText(labelOf(chosen));
  };
  return (
    <span className="cpick" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <input type="hidden" name={name} value={chosen} />
      <input
        ref={input}
        className="input"
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={id}
        aria-autocomplete="list"
        aria-labelledby={labelId}
        aria-invalid={invalid ? true : undefined}
        aria-activedescendant={open && shown[active] ? id + "-" + active : undefined}
        placeholder="Search by code or name"
        value={text}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          setText(event.target.value);
          setTyped(true);
          setOpen(true);
          setActive(0);
          if (chosen !== "") setChosen("");
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            setActive((current) => Math.min(shown.length - 1, Math.max(0, current + (event.key === "ArrowDown" ? 1 : -1))));
          } else if (event.key === "Enter" && open && shown[active]) {
            event.preventDefault();
            choose(shown[active]!);
          } else if (event.key === "Escape" && open) {
            event.stopPropagation();
            close();
          }
        }}
      />
      {open ? (
        <span className="cpick-list" role="listbox" id={id}>
          {shown.map((option, index) => (
            <span
              key={option.value}
              id={id + "-" + index}
              role="option"
              aria-selected={option.value === chosen}
              className={cx("cpick-opt", index === active && "on")}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.preventDefault();
                choose(option);
              }}
            >
              {option.label}
            </span>
          ))}
          {shown.length === 0 ? <span className="cpick-note">No account matches &ldquo;{text.trim()}&rdquo;.</span> : null}
        </span>
      ) : null}
    </span>
  );
}
