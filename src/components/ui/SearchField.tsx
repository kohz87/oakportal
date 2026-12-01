"use client";

import { useRef, type Ref } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

export interface SearchFieldProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  /** True while the results shown do not match the text yet: a small spinner shows. */
  busy?: boolean;
  /** What a screen reader hears after a search: "Searching…", then how many results. */
  announcement?: string;
  name?: string;
  className?: string;
  maxLength?: number;
  fieldRef?: Ref<HTMLDivElement>;
}

// The one search box: the magnifier, the text, a spinner while results catch up, and its own Clear search button that
// shows whenever there is text (the browser's own cross only shows with focus) and puts the cursor back in the box. Enter
// submits at once. The input is named by aria-label; the spinner and the button sit beside it, outside any label, and one
// visually hidden status line is always present for screen readers.
export function SearchField({ placeholder, value, onChange, onSubmit, busy = false, announcement = "", name, className, maxLength, fieldRef }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={cx("filter", "search-field", className)} ref={fieldRef} role="search" aria-busy={busy || undefined}>
      <Icon name="search" size={16} />
      <input
        ref={input}
        type="search"
        name={name}
        aria-label={placeholder}
        enterKeyHint="search"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || !onSubmit) return;
          event.preventDefault();
          onSubmit();
        }}
      />
      {busy ? <span className="search-spin" aria-hidden="true" /> : null}
      {value !== "" ? (
        <button
          type="button"
          className="search-clear"
          aria-label="Clear search"
          title="Clear search"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
        >
          ×
        </button>
      ) : null}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
