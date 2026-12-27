"use client";

import { useEffect, useState } from "react";
import { DOMSerializer, type Fragment } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { fieldDefinitions } from "@/lib/templates/own-fields/field-definitions";
import { textFieldKeys } from "@/lib/templates/own-fields/text-field-keys";
import type { PartialMap } from "@/lib/templates/render-types";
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
}

const KEY = new PluginKey("pasteFields");
const NO_WORDS: PartialMap = new Map();
const NO_SPECS: readonly FieldSpec[] = [];

// Lets the fields made in a text go along with its words when they are copied into another template or section, and asks when a field there has the same name for something else.
export function PasteFields({ editor, place, specs = NO_SPECS }: PasteFieldsProps) {
  const [asking, setAsking] = useState<FieldPaste | null>(null);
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
    editor.registerPlugin(
      new Plugin({
        key: KEY,
        props: {
          clipboardSerializer: copied,
          handlePaste: (view, event, slice) => {
            const came = copiedFields(event.clipboardData?.getData("text/html") ?? "");
            const paste = came.length > 0 ? pasteWithFields(view.state, slice, came, { words: words(), specs }) : null;
            if (!paste) return false;
            if (paste.clashes.length > 0) setAsking(paste);
            else view.dispatch(paste.put(view.state, "one"));
            return true;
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
