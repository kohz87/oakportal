"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { searchCompanyOptionsAction } from "./search-company-options-action";
import { cx } from "@/components/ui/cx";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { useFieldLabelId } from "@/components/ui/use-field-label-id";
import { announcePick } from "./announce-pick";
import { companyPickerKeyAction } from "./company-picker-key-action";
import { revealScrollTop } from "./reveal-scroll-top";
import type { SelectOption } from "@/components/ui/SelectInput";

export type CompanyPickerChoice = { value: string; label: string };

export interface CompanyPickerProps {
  /** The form field the chosen company id goes into. */
  name: string;
  /** What the page loaded: the company already chosen plus the first few by name. Typing searches the rest. */
  options: readonly SelectOption[];
  /** The chosen id when the page controls it (a URL filter); leave out for an uncontrolled field. */
  value?: string;
  defaultValue?: string;
  /** Called with the new id ("" when cleared), and the company name when one was picked. */
  onChange?: (value: string, label?: string) => void;
  disabled?: boolean;
  /** The text for "no company" (for example "All clients"); with it the field can be cleared. Without it a company is needed. */
  emptyLabel?: string;
  required?: boolean;
  /** The hint in the empty box; defaults to the empty label, or "Search companies". */
  placeholder?: string;
  /** False when emptying the box to type a search must not count as choosing "no company" (the top-bar picker). Default true. */
  clearOnEmpty?: boolean;
  /** Select the shown name when the box takes focus, so typing replaces it (a dialog that changes a company). */
  selectOnFocus?: boolean;
  "aria-label"?: string;
  className?: string;
}

const WAIT_MS = 200;

// Type-ahead company picker for long lists: the chosen company's name always shows, and typing looks companies up on the
// server (20 at a time), so no list is ever silently cut. The id travels in a hidden field named `name`.
export function CompanyPicker({ name, options, value, defaultValue = "", onChange, emptyLabel, required, disabled, className, placeholder, clearOnEmpty = true, selectOnFocus = false, ...rest }: CompanyPickerProps) {
  const id = useId();
  const fieldLabelId = useFieldLabelId();
  const start: CompanyPickerChoice[] = options.map((o) => (typeof o === "string" ? { value: o, label: o } : { value: o.value, label: o.label }));
  const known = useRef(new Map(start.map((o) => [o.value, o.label])));
  for (const o of start) known.current.set(o.value, o.label);
  const [picked, setPicked] = useState(value ?? defaultValue);
  const chosen = value ?? picked;
  const labelOf = (v: string) => (v ? (known.current.get(v) ?? "") : "");
  const [text, setText] = useState(labelOf(chosen));
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [found, setFound] = useState<readonly CompanyPickerChoice[] | null>(null);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLSpanElement>(null);

  // The highlighted row stays in view when the arrow keys move past the edge of the list.
  useEffect(() => {
    const box = list.current;
    const row = open && active >= 0 ? document.getElementById(id + "-" + active) : null;
    if (box && row) box.scrollTop = revealScrollTop(box.scrollTop, box.clientHeight, row.offsetTop, row.offsetHeight);
  }, [active, open, id]);

  // A new controlled value (the URL changed) shows its name.
  useEffect(() => {
    if (value !== undefined) setText(labelOf(value));
  }, [value]);

  useEffect(() => {
    if (!open || !typed) return;
    let stale = false;
    const timer = setTimeout(() => {
      searchCompanyOptionsAction(text).then((rows) => {
        if (stale) return;
        for (const row of rows) known.current.set(row.value, row.label);
        setFound(rows);
        setActive(rows.length ? 0 : -1);
      });
    }, WAIT_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [text, open, typed]);

  const shown: CompanyPickerChoice[] = typed && text.trim() ? [...(found ?? [])] : start.filter((o) => o.value !== "");
  const rows = emptyLabel !== undefined && !(typed && text.trim()) ? [{ value: "", label: emptyLabel }, ...shown.filter((o) => o.value !== "")] : shown;
  const searching = typed && text.trim() !== "" && found === null;

  const choose = (row: CompanyPickerChoice) => {
    known.current.set(row.value, row.label);
    setPicked(row.value);
    setText(row.value ? row.label : "");
    setOpen(false);
    setTyped(false);
    setFound(null);
    onChange?.(row.value, row.value ? row.label : undefined);
    // Picking from the list fires no input event, so the dialog or page around it is told by hand that something changed.
    if (input.current) markDialogDirty(input.current);
    // A pick is an input too: the form around it hides this field's old error at once (see useKeptForm).
    announcePick(hidden.current, row.value);
  };
  const close = () => {
    setOpen(false);
    setTyped(false);
    setFound(null);
    setText(labelOf(chosen));
  };
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    const action = companyPickerKeyAction(event.key, open, rows[active] !== undefined);
    if (action === "move") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(rows.length - 1, Math.max(0, i + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (action === "choose") {
      event.preventDefault();
      const row = rows[active];
      if (row) choose(row);
    } else if (action === "dismiss") {
      // Nothing is highlighted: close the list instead of leaving Enter doing nothing; the next Enter submits the form.
      event.preventDefault();
      close();
    } else if (action === "close") {
      event.stopPropagation();
      close();
    }
  };
  const missing = required === true && chosen === "";
  useEffect(() => {
    input.current?.setCustomValidity(missing ? "Choose a company" : "");
  }, [missing]);

  return (
    <span className={cx("cpick", className)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <input type="hidden" name={name} value={chosen} ref={hidden} />
      <input
        ref={input}
        className="input"
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? id + "-" + active : undefined}
        aria-label={rest["aria-label"]}
        aria-labelledby={rest["aria-label"] ? undefined : fieldLabelId}
        placeholder={placeholder ?? emptyLabel ?? "Search companies"}
        required={required}
        disabled={disabled}
        value={text}
        // A long name is cut in a narrow column; hovering shows all of it.
        title={text || undefined}
        onClick={() => setOpen(true)}
        // Without this the mouse button coming up drops the selection, and what is typed lands behind the old name.
        onMouseUp={selectOnFocus && !typed ? (event) => event.preventDefault() : undefined}
        onFocus={selectOnFocus ? (event) => event.target.select() : undefined}
        onChange={(event) => {
          setText(event.target.value);
          setTyped(true);
          setOpen(true);
          // Drop the last search's rows until the new search answers, so Enter can never pick a stale match.
          setFound(null);
          setActive(-1);
          if (clearOnEmpty && event.target.value === "" && emptyLabel !== undefined && chosen !== "") {
            setPicked("");
            onChange?.("");
          }
        }}
        onKeyDown={onKey}
      />
      {open ? (
        <span className="cpick-list" role="listbox" id={id} ref={list}>
          {rows.map((row, index) => (
            <span
              key={row.value || "none"}
              id={id + "-" + index}
              role="option"
              title={row.label}
              aria-selected={row.value === chosen}
              className={cx("cpick-opt", index === active && "on", row.value === "" && "mut")}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                // Inside a Field's label a click would pass on to the input and open the list again.
                event.preventDefault();
                choose(row);
              }}
            >
              <span className="cpick-txt">{row.label}</span>
            </span>
          ))}
          {searching ? <span className="cpick-note">Searching...</span> : null}
          {!searching && typed && text.trim() && rows.length === 0 ? <span className="cpick-note">No company matches &ldquo;{text.trim()}&rdquo;.</span> : null}
          {!typed && rows.length >= 20 ? <span className="cpick-note">Type to find other companies.</span> : null}
        </span>
      ) : null}
    </span>
  );
}
