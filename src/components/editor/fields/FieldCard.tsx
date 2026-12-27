"use client";

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { fieldFacts } from "@/lib/templates/own-fields/field-facts";
import { fieldUses } from "@/lib/templates/own-fields/field-uses";
import { templateFields } from "@/lib/templates/own-fields/template-fields";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { SECTION_VIEW } from "../section-view";
import { sightBand } from "../sight-band";
import { editorFieldNames } from "./editor-field-names";

const NO_WORDS: ReadonlyMap<string, TiptapNode> = new Map();
const NO_SPECS: readonly FieldSpec[] = [];
// The mouse rests on a field this long before its card shows, so that crossing the paper shows none.
const REST = 300;
const WIDTH = 300;
const HEIGHT = 130;

type Shown = { isTouched: boolean; key: string; each: string | null; zero: string | null; left: number; top?: number; bottom?: number };

// What the field under the mouse, or the one the cursor is in, is: its name, where it comes from, whether it has to be filled in, and how often it is used. It lies beside the field and takes no press; Escape hides it. A screen reader is told of the one the cursor is in, by a line that is always there.
export function FieldCard({ editor, specs = NO_SPECS }: { editor: Editor; specs?: readonly FieldSpec[] }) {
  const [shown, setShown] = useState<Shown | null>(null);
  useEffect(() => {
    const { dom } = editor.view;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let over: HTMLElement | null = null;
    let now: HTMLElement | null = null;
    const touched = () => (editor.isFocused && editor.state.selection.empty ? dom.querySelector<HTMLElement>(".oak-field-on[data-key]") : null);
    const show = (field: HTMLElement | null) => {
      now = field;
      const box = field?.isConnected ? [...field.getClientRects()].find(({ height }) => height > 0) : undefined;
      const band = sightBand();
      const key = field?.dataset.key ?? field?.dataset.field;
      if (!box || !key || box.bottom < band.top || box.top > band.bottom) return setShown(null);
      const place = box.bottom + HEIGHT < band.bottom ? { top: box.bottom + 8 } : { bottom: window.innerHeight - box.top + 8 };
      setShown({ isTouched: field === touched(), key, each: field!.dataset.each ?? null, zero: field!.dataset.zero ?? null, left: Math.max(8, Math.min(box.left, document.documentElement.clientWidth - WIDTH - 8)), ...place });
    };
    const later = (after: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => show(over ?? touched()), after);
    };
    const point = (event: MouseEvent) => {
      const field = event.buttons === 0 && event.target instanceof Element ? event.target.closest<HTMLElement>("[data-key],[data-field]") : null;
      if (field === over) return;
      over = field;
      later(REST);
    };
    const leave = () => {
      over = null;
      later(0);
    };
    // Typing and moving the cursor speak for the cursor, wherever the mouse was left.
    const follow = ({ transaction }: { transaction?: { docChanged: boolean; selectionSet: boolean } }) => {
      if (transaction && !transaction.docChanged && !transaction.selectionSet) return;
      over = null;
      later(0);
    };
    const stay = () => now && show(now);
    const hide = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      clearTimeout(timer);
      show(null);
    };
    dom.addEventListener("mouseover", point);
    dom.addEventListener("mouseleave", leave);
    document.addEventListener("keydown", hide);
    window.addEventListener("scroll", stay, { passive: true });
    window.addEventListener("resize", stay);
    editor.on("transaction", follow);
    editor.on("focus", follow);
    editor.on("blur", follow);
    return () => {
      clearTimeout(timer);
      dom.removeEventListener("mouseover", point);
      dom.removeEventListener("mouseleave", leave);
      document.removeEventListener("keydown", hide);
      window.removeEventListener("scroll", stay);
      window.removeEventListener("resize", stay);
      editor.off("transaction", follow);
      editor.off("focus", follow);
      editor.off("blur", follow);
    };
  }, [editor]);
  if (!shown) return <p role="status" className="sr-only" />;
  const { isTouched, key, each, zero, ...place } = shown;
  const words = SECTION_VIEW.getState(editor.state)?.words ?? NO_WORDS;
  const doc = editor.getJSON() as TiptapNode;
  const field = templateFields(doc, words, specs).find((one) => one.key === key);
  const name = editorFieldNames(editor.state.doc, words).get(key) ?? field?.label;
  const facts = fieldFacts({ key, name, field, each, uses: fieldUses(doc, words, key) });
  const lines = [fieldPlaceholder(key, null, name), facts.source, facts.needed, facts.used, ...(zero ? ["Prints " + zero] : [])];
  return (
    <>
      <p role="status" className="sr-only">{isTouched ? lines.join(". ") : ""}</p>
      <div className="tpl-field-card" aria-hidden="true" style={{ ...place, width: WIDTH }}>
        {lines.map((line, index) => (index === 0 ? <b key={index}>{line}</b> : <span key={index}>{line}</span>))}
      </div>
    </>
  );
}
