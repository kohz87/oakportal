"use client";

import { useCallback, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";
import { FIELD_DATE_PATTERNS } from "@/lib/templates/field-look/date-patterns";
import type { FieldLook } from "@/lib/templates/field-look/field-look-types";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { selectedFields } from "./selected-fields";
import { setFieldLook } from "./set-field-look";

const EXAMPLE = "2026-12-01";
const PLAIN_DATE = "d MMM yyyy";
const CASES: readonly { value: FieldLook["letterCase"]; label: string }[] = [
  { value: null, label: "As typed" },
  { value: "upper", label: "CAPITALS" },
  { value: "title", label: "Title Case" },
];

// How the field the cursor is in prints: its letters, and a date in one of the patterns of the list. Only there while a field is selected.
export function FieldLookMenu({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(box, open, close);
  const fields = selectedFields(editor.state);
  if (fields.length === 0) return null;
  const isNow = (test: (look: FieldLook | null) => boolean) => (fields.every(({ look }) => test(look)) ? "true" : undefined);
  const pick = (change: Parameters<typeof setFieldLook>[1]) => {
    setOpen(false);
    setFieldLook(editor, change);
    editor.commands.focus();
  };
  // A pattern that came from a Word file and is not in the list stands under it.
  const own = [...new Set(fields.flatMap(({ look }) => (look?.date && !(FIELD_DATE_PATTERNS as readonly string[]).includes(look.date) ? [look.date] : [])))];
  return (
    <span className="tpl-pop-anchor" ref={box}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        Field prints
        <Icon name="down" size={14} />
      </button>
      {open ? (
        <span className="pop tpl-pop-list tpl-size-list" role="menu">
          <span className="tpl-pop-group">Letters</span>
          {CASES.map(({ value, label }) => (
            <button key={label} type="button" role="menuitem" aria-current={isNow((look) => (look?.letterCase ?? null) === value)} onClick={() => pick({ letterCase: value })}>
              {label}
            </button>
          ))}
          <span className="tpl-pop-group">A date</span>
          {[...FIELD_DATE_PATTERNS, ...own].map((pattern) => (
            <button key={pattern} type="button" role="menuitem" aria-current={isNow((look) => (look?.date ?? PLAIN_DATE) === pattern)} onClick={() => pick({ date: pattern === PLAIN_DATE ? null : pattern })}>
              {formatPatternDate(EXAMPLE, pattern)}
            </button>
          ))}
        </span>
      ) : null}
    </span>
  );
}
