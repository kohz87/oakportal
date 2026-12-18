"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { useFieldLabelId } from "@/components/ui/use-field-label-id";
import { ssicOptionLabel } from "@/lib/ssic/ssic-option-label";
import { searchSsicAction } from "../actions/search-ssic-action";
import { decideSsicKey } from "../_lib/decide-ssic-key";
import { findExactSsic } from "../_lib/find-exact-ssic";
import { resolveSsicLeave } from "../_lib/resolve-ssic-leave";
import { useSsicSearch, type SsicOption } from "../_lib/use-ssic-search";

export interface SsicComboboxProps {
  name: string;
  defaultValue: string;
  invalid?: boolean;
  onChoose: (code: string, description: string) => void;
  ariaLabelledBy?: string;
}

// The SSIC code box. Typing searches the list by code and description; Down and Enter choose a code (which fills the
// description beside it). Leaving the box keeps a 5-digit code even when it is not in the list, clears a blank box, and
// puts back the last kept code when what is typed is neither. A stored code that is not in the list is shown and posted as it is.
export function SsicCombobox({ name, defaultValue, invalid = false, onChoose, ariaLabelledBy }: SsicComboboxProps) {
  const listId = useId();
  const fieldLabelId = useFieldLabelId();
  const [text, setText] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const kept = useRef(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);
  // Set when Tab took the highlighted code, so the blur that follows does not apply the leave rule to the old text.
  const tookOnTab = useRef(false);
  const search = useSsicSearch(text, open);
  const close = (value: string) => {
    kept.current = value;
    setText(value);
    setOpen(false);
    setActive(-1);
  };
  const choose = (option: SsicOption) => {
    close(option.code);
    onChoose(option.code, option.description);
    // A pick with the mouse fires no input event, so tell the form it has changed.
    if (inputRef.current) markDialogDirty(inputRef.current);
  };
  const leave = () => {
    if (tookOnTab.current) {
      tookOnTab.current = false;
      return;
    }
    const result = resolveSsicLeave(text, kept.current, search.options);
    // Only a code the person typed fills the description: leaving a stored code untouched changes nothing.
    if (result.option && result.value !== kept.current) {
      choose(result.option);
      return;
    }
    const lookup = result.value !== kept.current && result.value !== "" && !result.option;
    close(result.value);
    // A code typed in full that the shown results did not have (the search had not caught up): look it up, and fill the
    // description when the list has it and the box still holds that code.
    if (lookup) {
      void findExactSsic(result.value, searchSsicAction).then((found) => {
        if (found && kept.current === found.code) {
          onChoose(found.code, found.description);
          if (inputRef.current) markDialogDirty(inputRef.current);
        }
      });
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, search.options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else {
      const decision = decideSsicKey(event.key, { open, active, options: search.options });
      if (decision.prevent) event.preventDefault();
      if (decision.step === "choose") {
        tookOnTab.current = event.key === "Tab";
        choose(decision.option);
      }
      else if (decision.step === "leave") leave();
      else if (decision.step === "escape") {
        setText(kept.current);
        setOpen(false);
        setActive(-1);
      }
    }
  };
  const optionId = (index: number) => listId + "-" + index;
  return (
    <span className="cpick">
      <input
        ref={inputRef}
        name={name}
        role="combobox"
        type="text"
        autoComplete="off"
        className="input"
        value={text}
        aria-labelledby={ariaLabelledBy ?? fieldLabelId}
        aria-invalid={invalid || undefined}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={active >= 0 && search.options[active] ? optionId(active) : undefined}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={leave}
        onKeyDown={onKeyDown}
      />
      {open ? (
        <span className="cpick-list" role="listbox" id={listId}>
          {search.options.map((option, index) => (
            <span
              key={option.code}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              className={index === active ? "cpick-opt on" : "cpick-opt"}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={(event) => {
                event.preventDefault();
                choose(option);
              }}
            >
              {ssicOptionLabel(option)}
            </span>
          ))}
          {search.busy && search.options.length === 0 ? <span className="cpick-note" role="status">Searching…</span> : null}
          {search.failed ? (
            <span className="cpick-note" role="status">
              Codes cannot be searched right now. You can still type a 5-digit code.
            </span>
          ) : null}
          {!search.busy && !search.failed && search.options.length === 0 ? (
            <span className="cpick-note" role="status">
              No code matches
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
