"use client";

import { useContext, useRef, type KeyboardEvent } from "react";
import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { DocumentFontsContext } from "./document-fonts-context";

export interface FontSelectProps {
  label: string;
  /** null: several fonts, shown as blank. "default": the template's, whatever it is. */
  value: FontKey | "default" | null;
  /** null: back to the template's font. */
  onPick: (font: FontKey | null) => void;
  /** The person has chosen: a pick with the mouse, or Enter. Not while they step through the list with the keys, where every step is an onPick. */
  onDone?: () => void;
  /** Offers the way back to the template's font. */
  clearable?: boolean;
  /** The id of the form it belongs to, when that is not the one around it. */
  form?: string;
}

// The list of fonts. One that is in use stays in it even when its file is not on this server.
export function FontSelect({ label, value, onPick, onDone, clearable = false, form }: FontSelectProps) {
  const offered = useContext(DocumentFontsContext);
  // A key that changes the closed list changes it at once. Space, F4 and Alt with an arrow open it instead, and what is picked there is a choice.
  const stepping = useRef(false);
  const stop = () => void (stepping.current = false);
  const onKeyDown = ({ key, altKey }: KeyboardEvent) => void (stepping.current = !altKey && !["Enter", " ", "F4"].includes(key));
  return (
    <select
      className="input tpl-font"
      aria-label={label}
      title={label}
      form={form}
      value={value ?? ""}
      onChange={(event) => {
        onPick(event.target.value === "default" ? null : (event.target.value as FontKey));
        if (!stepping.current) onDone?.();
      }}
      onKeyDown={onKeyDown}
      onKeyUp={({ key }) => {
        stop();
        if (key === "Enter") onDone?.();
      }}
      onPointerDown={stop}
      onBlur={stop}
    >
      {value === null ? <option value="" hidden aria-label="Several fonts" /> : null}
      {clearable ? <option value="default">Template default</option> : null}
      {FONT_KEYS.filter((key) => key === value || offered.includes(key)).map((key) => (
        <option key={key} value={key}>
          {DOCUMENT_FONTS[key].label}
        </option>
      ))}
    </select>
  );
}
