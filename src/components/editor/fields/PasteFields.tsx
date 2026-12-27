"use client";

import { useEffect, useRef, useState } from "react";
import { DOMSerializer, type Fragment, type Slice } from "@tiptap/pm/model";
import { Plugin, PluginKey, Selection } from "@tiptap/pm/state";
import { dropPoint } from "@tiptap/pm/transform";
import type { EditorView } from "@tiptap/pm/view";
import type { Editor } from "@tiptap/react";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { fieldDefinitions } from "@/lib/templates/own-fields/field-definitions";
import { textFieldKeys } from "@/lib/templates/own-fields/text-field-keys";
import type { PartialMap } from "@/lib/templates/render-types";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { SECTION_VIEW } from "../section-view";
import { COPIED_FIELDS, copiedFields } from "./copied-fields";
import { FieldClashDialog } from "./FieldClashDialog";
import { pasteWithFields, type FieldPaste } from "./paste-with-fields";

export interface PasteFieldsProps {
  editor: Editor;
  place: "template" | "section";
  /** What is known of the fields of the text besides what it says itself. */
  specs?: readonly FieldSpec[];
  /** Gets the wording of these sections of the library, which the page may not have yet; answers why it could not. */
  onNeed?: (names: string[]) => Promise<string | null>;
}

const KEY = new PluginKey("pasteFields");
const NO_WORDS: PartialMap = new Map();
const NO_SPECS: readonly FieldSpec[] = [];

// Lets the fields made in a text go along with its words when they are copied or dragged into another template or section, and asks when a field there has the same name for something else.
export function PasteFields({ editor, place, specs = NO_SPECS, onNeed }: PasteFieldsProps) {
  const [asking, setAsking] = useState<FieldPaste | null>(null);
  const need = useRef(onNeed);
  useEffect(() => void (need.current = onNeed));
  useEffect(() => {
    const words = () => SECTION_VIEW.getState(editor.state)?.words ?? NO_WORDS;
    const plain = DOMSerializer.fromSchema(editor.schema);
    const copied = new DOMSerializer(plain.nodes, plain.marks);
    copied.serializeFragment = (content: Fragment, options, target) => {
      const box = plain.serializeFragment(content, options, target);
      const named = new Set(textFieldKeys({ type: "doc", content: (content.toJSON() ?? []) as TiptapNode[] }));
      const fields = [...fieldDefinitions(editor.getJSON() as TiptapNode, words()).values()].filter(({ key }) => named.has(key));
      if (fields.length > 0) [...box.childNodes].find((one) => one instanceof HTMLElement)?.setAttribute(COPIED_FIELDS, JSON.stringify(fields));
      return box;
    };
    // Whether it takes care of what comes in; at: where it is dropped, else it goes where the cursor is.
    const take = (view: EditorView, slice: Slice, data: DataTransfer | null, at?: number): boolean => {
      const came = copiedFields(data?.getData("text/html") ?? "");
      const read = () => pasteWithFields(view.state, slice, came, { words: words(), specs });
      const put = (paste: FieldPaste | null) => {
        if (paste && paste.clashes.length > 0) setAsking(paste);
        else if (paste) view.dispatch(paste.put(view.state, "one"));
      };
      const first = read();
      if (!first) return false;
      if (at !== undefined) view.dispatch(view.state.tr.setSelection(Selection.near(view.state.doc.resolve(at))));
      const unread = templatePartialKeys({ type: "doc", content: (slice.content.toJSON() ?? []) as TiptapNode[] }).filter((name) => !words().has(name));
      if (unread.length === 0 || !need.current) put(first);
      // One that can't be read is in no library any more: its place says so.
      else void need.current(unread).then(() => !view.isDestroyed && put(read()));
      return true;
    };
    editor.registerPlugin(
      new Plugin({
        key: KEY,
        props: {
          clipboardSerializer: copied,
          handlePaste: (view, event, slice) => take(view, slice, event.clipboardData),
          // What is moved within this text brings nothing new.
          handleDrop: (view, event, slice) => {
            const at = view.dragging ? null : view.posAtCoords({ left: event.clientX, top: event.clientY });
            return at !== null && take(view, slice, event.dataTransfer, dropPoint(view.state.doc, at.pos, slice) ?? at.pos);
          },
        },
      }),
    );
    return () => void editor.unregisterPlugin(KEY);
  }, [editor, specs]);
  if (!asking) return null;
  const answer = (way: "one" | "both") => {
    setAsking(null);
    editor.view.dispatch(asking.put(editor.state, way));
    editor.commands.focus();
  };
  return <FieldClashDialog clashes={asking.clashes} place={place} coming="words" onOne={() => answer("one")} onBoth={() => answer("both")} onClose={() => setAsking(null)} />;
}
