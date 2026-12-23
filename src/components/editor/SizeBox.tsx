"use client";

import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";
import { SIZE_LIST } from "@/lib/templates/letter/document-fonts";
import { readTypedSize } from "./read-typed-size";

export interface SizeBoxProps {
  label: string;
  /** null: several sizes, shown as blank. "default": the template's, whatever it is. */
  value: number | "default" | null;
  /** null: back to the template's size. */
  onPick: (sizePt: number | null) => void;
  /** The person has chosen: Enter, or a pick from the list. Without it the keyboard stays in the box. */
  onDone?: () => void;
  /** Offers the way back to the template's size. */
  clearable?: boolean;
  /** The id of the form it belongs to, when that is not the one around it. */
  form?: string;
}

// A size in points: typed, picked from the list, or stepped through the list with the arrow keys. Enter or leaving the box sets it, Escape does not.
export function SizeBox({ label, value, onPick, onDone, clearable = false, form }: SizeBoxProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(box, open, close);
  const pick = (sizePt: number | null) => {
    setOpen(false);
    setTyped(null);
    onPick(sizePt);
    if (onDone) onDone();
    else box.current?.querySelector("input")?.focus();
  };
  const settle = () => {
    const sizePt = typed === null ? null : readTypedSize(typed);
    setTyped(null);
    if (sizePt !== null && sizePt !== value) onPick(sizePt);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (!onDone) return settle();
      // Leaving the box sets the size, once.
      event.currentTarget.blur();
      onDone();
    } else if (event.key === "Escape") setTyped(null);
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const now = (typed === null ? null : readTypedSize(typed)) ?? (typeof value === "number" ? value : 11);
      const next = event.key === "ArrowUp" ? SIZE_LIST.find((size) => size > now) : SIZE_LIST.findLast((size) => size < now);
      if (next) setTyped(String(next));
    }
  };
  return (
    <span className="tpl-pop-anchor tpl-size" ref={box}>
      <input
        className="input"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        title={label}
        placeholder={value === "default" ? "Size" : undefined}
        form={form}
        value={typed ?? (typeof value === "number" ? String(value) : "")}
        onChange={(event) => setTyped(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={settle}
        onKeyDown={onKeyDown}
      />
      <button type="button" className="btn sm" aria-label={label + ", list"} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="down" size={14} />
      </button>
      {open ? (
        <span className="pop tpl-pop-list tpl-size-list" role="menu">
          {clearable ? (
            <button type="button" role="menuitem" onClick={() => pick(null)}>
              Template default
            </button>
          ) : null}
          {SIZE_LIST.map((size) => (
            <button key={size} type="button" role="menuitem" aria-current={size === value ? "true" : undefined} onClick={() => pick(size)}>
              {size}
            </button>
          ))}
        </span>
      ) : null}
    </span>
  );
}
