"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { TextInput } from "@/components/ui";
import { filterComboOptions } from "./filter-combo-options";

export interface PublicSearchableSelectProps {
  id: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  required: boolean;
  /** The question cannot be changed. */
  disabled?: boolean;
  /** The hint in the search box; "Search" when the question has none. */
  placeholder?: string;
  aria: { "aria-describedby"?: string; "aria-invalid"?: boolean };
}

// More than seven choices get a search box after the page loads. Before that, and with script off, it is the plain select.
// The real select stays in the form (hidden) so the value is posted the same way.
export function PublicSearchableSelect({ id, name, options, value, required, disabled = false, placeholder, aria }: PublicSearchableSelectProps) {
  const [enhanced, setEnhanced] = useState(false);
  const [picked, setPicked] = useState(value);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  // -1 until the person arrows or types, so Enter on a freshly opened list picks nothing.
  const [active, setActive] = useState(-1);
  const mounted = useRef(false);
  const listId = useId();
  const selectRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    setEnhanced(options.length > 7);
  }, [options.length]);

  // The picked value reaches the real select after the page paints; its change event then tells the form's rules (a question that
  // waits for this answer) that the answer moved, the way a pick in a plain select does. The first value is not announced.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (enhanced) selectRef.current?.dispatchEvent(new Event("change", { bubbles: true }));
    // Only a change of the pick is announced.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  // The active item stays in view while arrowing through a long list.
  useEffect(() => {
    if (open && active >= 0 && typeof document !== "undefined") document.getElementById(id + "-opt-" + active)?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, id]);

  if (!enhanced) {
    return (
      <select id={id} className="input" name={name} defaultValue={value} required={required} disabled={disabled} {...aria}>
        <option value="">Choose one</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  // A long list (SSIC has well over a thousand codes) shows its first 50 matches and asks the person to type more.
  const { shown, more } = filterComboOptions(options, typing ? query : "");
  const selectedLabel = options.find((option) => option.value === picked)?.label ?? "";
  const pick = (index: number) => {
    const choice = shown[index];
    if (!choice) return;
    setPicked(choice.value);
    setQuery("");
    setTyping(false);
    setActive(-1);
    setOpen(false);
  };
  const clear = () => {
    setPicked("");
    setQuery("");
    setTyping(false);
    setActive(-1);
  };
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, shown.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      // Only an open list with an active item takes Enter; on a closed list it submits the form as in any field.
      if (!open) return;
      event.preventDefault();
      if (active >= 0) pick(active);
    } else if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
      setTyping(false);
      setActive(-1);
    }
  };

  return (
    <div className="pub-combo">
      <TextInput
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? id + "-opt-" + active : undefined}
        value={typing ? query : selectedLabel}
        placeholder={placeholder || "Search"}
        onChange={(event) => {
          setQuery(event.target.value);
          setTyping(true);
          setOpen(true);
          setActive(0);
        }}
        onFocus={(event) => {
          setOpen(true);
          event.target.select?.();
        }}
        onClick={(event) => {
          // A click on a box that already has focus (after a pick) opens the list again and selects the wording to type over.
          setOpen(true);
          event.currentTarget.select?.();
        }}
        onKeyDown={onKey}
        onBlur={() => {
          setOpen(false);
          setQuery("");
          setTyping(false);
          setActive(-1);
        }}
        autoComplete="off"
        disabled={disabled}
        {...aria}
      />
      {picked === "" ? null : (
        <button type="button" className="pub-combo-clear" aria-label="Clear answer" onClick={clear}>
          ×
        </button>
      )}
      <select ref={selectRef} id={id + "-native"} name={name} value={picked} onChange={(event) => setPicked(event.target.value)} className="sr-only" disabled={disabled} tabIndex={-1} aria-hidden="true">
        <option value="">Choose one</option>
        {/* Every choice stays drawn here: the page's rules rewrite this select's options, and React must always find the same ones. */}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {open ? (
        <ul id={listId} role="listbox" className="pub-combo-list" onMouseDown={(event) => event.preventDefault()}>
          {shown.length === 0 ? <li className="mut">Nothing matches</li> : null}
          {shown.map((option, index) => (
            <li
              key={option.value}
              id={id + "-opt-" + index}
              role="option"
              aria-selected={option.value === picked}
              className={index === active ? "pub-combo-active" : undefined}
              onMouseDown={(event) => {
                event.preventDefault();
                pick(index);
              }}
            >
              {option.label}
            </li>
          ))}
          {more > 0 ? (
            <li role="presentation" className="mut">
              {more + " more. Type to narrow the list."}
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
