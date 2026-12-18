"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "./Icon";
import { MenuPop } from "./MenuPop";
import { valueMenuStep } from "./value-menu-step";

export interface ValueMenuItem {
  value: string;
  label: string;
  current?: boolean;
}

export interface ValueMenuProps {
  /** Names the menu for screen readers, e.g. "Change client stage". */
  label: string;
  /** The bold text on the button. */
  value: string;
  items: readonly ValueMenuItem[];
  onPick: (value: string) => void;
  disabled?: boolean;
}

// A value that opens a short list to change it: the bold value with a down chevron. Enter, Space or ArrowDown opens it,
// the arrow keys, Home and End move between the items (the open menu starts on the current one), picking one closes it, and Escape or an outside click closes it without a change.
export function ValueMenu({ label, value, items, onPick, disabled = false }: ValueMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const popId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  // The menu opens with focus on the current item, so the person sees where they are.
  useEffect(() => {
    if (open) popRef.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus();
  }, [open]);

  function openFromKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowDown" || open) return;
    event.preventDefault();
    setOpen(true);
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>) {
    const options = Array.from(popRef.current?.querySelectorAll<HTMLButtonElement>(".value-menu-item") ?? []);
    const to = valueMenuStep(event.key, options.indexOf(event.currentTarget), options.length);
    if (to === null) return;
    event.preventDefault();
    options[to]?.focus();
  }

  return (
    <span className="value-menu-wrap" ref={ref}>
      <button
        type="button"
        className="value-menu"
        aria-label={label + ": " + value}
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        disabled={disabled}
        onClick={() => setOpen((was) => !was)}
        onKeyDown={openFromKey}
      >
        <b>{value}</b>
        <Icon name="down" size={16} />
      </button>
      {open ? (
        <MenuPop label={label} id={popId} popRef={popRef}>
          {items.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-current={item.current ? "true" : undefined}
              className="value-menu-item"
              onKeyDown={moveFocus}
              onClick={() => {
                setOpen(false);
                onPick(item.value);
              }}
            >
              <span>{item.label}</span>
              {item.current ? <Icon name="check" size={16} /> : null}
            </button>
          ))}
        </MenuPop>
      ) : null}
    </span>
  );
}
