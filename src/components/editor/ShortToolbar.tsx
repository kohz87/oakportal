"use client";

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import type { Editor } from "@tiptap/react";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { EditorHistoryButtons } from "./EditorHistoryButtons";
import { IndentButtons } from "./IndentButtons";
import { InlineStyleButtons } from "./InlineStyleButtons";
import { InsertFieldMenu } from "./InsertFieldMenu";
import { ToolbarButton } from "./ToolbarButton";

const ALIGNS = [["left", "Left", "Align left"], ["center", "Centre", "Align centre"], ["justify", "Justify", "Justify"]] as const;

// As in templates.css.
const LOW = "(max-height:640px)";

export interface ShortToolbarProps {
  editor: Editor;
  /** Offers the fields to put in. A document has its values already. */
  fields?: boolean;
  /** The list of people of the section the cursor is in. */
  repeat?: SectionRepeat | null;
  /** What is known of the fields of the text besides what it says itself. */
  specs?: readonly FieldSpec[];
  /** Asked before a control that changes the text: false when there is no text to change, which it then says itself. field: it is the menu that puts in a field. */
  mayChange?: (field: boolean) => boolean;
  /** Said at the end of its row. */
  end?: ReactNode;
  /** What few changes need, under More. */
  children: ReactNode;
}

// The toolbar of a section of the library, of a template and of a document: what most changes need, in one row, and the rest under More.
export function ShortToolbar({ editor, fields = true, repeat, specs, mayChange, end, children }: ShortToolbarProps) {
  const [more, setMore] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  // On a low screen the rest lies over the paper (tpl-toolbar-more), so a press in the text puts it away.
  useEffect(() => {
    if (!more) return;
    const press = (event: MouseEvent) => {
      if (window.matchMedia(LOW).matches && event.target instanceof Element && !bar.current?.contains(event.target) && event.target.closest(".tpl-paper")) setMore(false);
    };
    document.addEventListener("mousedown", press);
    return () => document.removeEventListener("mousedown", press);
  }, [more]);
  const ask = {
    onClickCapture: (event: SyntheticEvent) => {
      if (!mayChange || mayChange(false)) return;
      event.preventDefault();
      event.stopPropagation();
    },
  };
  return (
    <div className="tpl-toolbar tpl-toolbar-groups tpl-toolbar-wrap" role="toolbar" aria-label="Formatting" ref={bar}>
      <EditorHistoryButtons editor={editor} />
      <span className="tpl-group" {...ask}>
        <InlineStyleButtons editor={editor} />
      </span>
      <span className="tpl-group" {...ask}>
        {ALIGNS.map(([value, text, label]) => (
          <ToolbarButton key={value} label={label} active={editor.isActive({ textAlign: value })} onClick={() => editor.chain().focus().setTextAlign(value).run()}>
            {text}
          </ToolbarButton>
        ))}
      </span>
      <span className="tpl-group" {...ask}>
        <IndentButtons editor={editor} />
      </span>
      {fields ? (
        <span className="tpl-group">
          <InsertFieldMenu editor={editor} repeat={repeat} specs={specs} mayInsert={mayChange && (() => mayChange(true))} />
        </span>
      ) : null}
      <button type="button" className="btn sm" aria-expanded={more} onClick={() => setMore(!more)}>
        {more ? "Less" : "More"}
      </button>
      {end}
      {more ? (
        <div className="tpl-toolbar-more" {...ask}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
