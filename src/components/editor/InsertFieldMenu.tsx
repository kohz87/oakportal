"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Transaction } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { useDismiss } from "@/components/shell/useDismiss";
import { ConfirmDialog, Icon } from "@/components/ui";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { templateFields, type TemplateField } from "@/lib/templates/own-fields/template-fields";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { bringIntoSight } from "./bring-into-sight";
import { dateNodes } from "./date-nodes";
import { FieldDialog } from "./fields/FieldDialog";
import { FieldList } from "./fields/FieldList";
import { fieldPlaces } from "./fields/field-places";
import { fieldUsedText } from "./fields/field-used-text";
import { goToInsertPlace } from "./fields/go-to-insert-place";
import { INSERT_MARKER } from "./fields/insert-marker";
import { kindOfWords } from "./fields/kind-of-words";
import { placeWords } from "./fields/place-words";
import { removeField } from "./fields/remove-field";
import { selectedWords } from "./fields/selected-words";
import { writeField } from "./fields/write-field";
import { paragraphNode } from "./paragraph-node";
import { SECTION_VIEW } from "./section-view";
import { textNode } from "./text-node";
import { typingPlace } from "./typing-place";

export interface InsertFieldMenuProps {
  editor: Editor;
  /** The list of people of the section the cursor is in. */
  repeat?: SectionRepeat | null;
  /** What is known of the fields of the text besides what it says itself. */
  specs?: readonly FieldSpec[];
  /** Asked before something goes in: false when there is no place for it, which it then says itself. */
  mayInsert?: () => boolean;
}

const NO_WORDS: ReadonlyMap<string, TiptapNode> = new Map();
const NO_SPECS: readonly FieldSpec[] = [];

// Puts a field, a date in the look that was picked, or a list that repeats, in the text as the token the renderer fills in, and makes, changes and removes the fields of the text.
export function InsertFieldMenu({ editor, repeat = null, specs = NO_SPECS, mayInsert }: InsertFieldMenuProps) {
  const [open, setOpen] = useState(false);
  const [making, setMaking] = useState<{ name: string; words: string | null } | null>(null);
  const [changing, setChanging] = useState<TemplateField | null>(null);
  const [removing, setRemoving] = useState<TemplateField | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const isBusy = open || making !== null || changing !== null;
  const fields = isBusy ? templateFields(editor.getJSON() as TiptapNode, SECTION_VIEW.getState(editor.state)?.words ?? NO_WORDS, specs) : [];
  const used = (field: TemplateField) => fieldUsedText(fieldPlaces(editor.state.doc, field.key));
  // The text shows where a field goes in for as long as one is looked for or made. With no place for it there is nothing to show.
  const isMarked = (open || making !== null) && (SECTION_VIEW.getState(editor.state) === undefined || typingPlace(editor.state) === "text");
  useEffect(() => {
    if (!isMarked || editor.isDestroyed) return;
    const mark = (on: boolean) => editor.view.dispatch(editor.state.tr.setMeta(INSERT_MARKER, on).setMeta("addToHistory", false));
    mark(true);
    bringIntoSight(editor.view.dom.querySelector(".tpl-insert-mark,.tpl-insert-over")?.getBoundingClientRect() ?? null);
    return () => {
      if (!editor.isDestroyed) mark(false);
    };
  }, [editor, isMarked]);
  const insert = (action: () => void) => {
    close();
    if (!mayInsert || mayInsert()) action();
  };
  const run = (tr: Transaction) => {
    editor.view.dispatch(tr);
    editor.commands.focus();
  };
  return (
    <div className="tpl-pop-anchor" ref={ref}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="plus" size={15} />
        Insert field
      </button>
      {open ? (
        <FieldList
          fields={fields}
          repeat={repeat}
          words={selectedWords(editor.state)}
          place={isMarked ? placeWords(editor.state) : null}
          onNew={(name) => insert(() => setMaking({ name, words: selectedWords(editor.state) }))}
          onChange={(field) => {
            close();
            setChanging(field);
          }}
          onPick={(key, look) =>
            insert(() => {
              const { space, go } = goToInsertPlace(editor.state);
              if (look) editor.chain().focus().command(go).insertContent([...(space ? [textNode(space)] : []), ...dateNodes(key, look)]).unsetMark(FIELD_LOOK).run();
              else editor.chain().focus().command(go).insertContent(textNode(space + "{{" + key + "}}")).run();
            })
          }
          onRepeat={(block) =>
            insert(() => {
              editor
                .chain()
                .focus()
                .command(goToInsertPlace(editor.state).go)
                .insertContent([paragraphNode("{{#each " + block.list + " as " + block.alias + "}}"), ...block.fields.map((field) => paragraphNode("{{" + field.key + "}}")), paragraphNode("{{/each}}")])
                .run();
            })
          }
        />
      ) : null}
      {making ? (
        <FieldDialog
          field={null}
          start={{ label: making.name, ...kindOfWords(making.words ?? "") }}
          isWords={making.words !== null}
          others={fields}
          taken={new Set([...fields, ...specs].map(({ key }) => key))}
          repeat={repeat}
          onSave={(field, look) => {
            setMaking(null);
            const { space, go } = goToInsertPlace(editor.state);
            run(writeField(editor.state, field, { look, go, before: space || (field.type === "currency" ? kindOfWords(making.words ?? "").before : undefined) }));
          }}
          onClose={() => setMaking(null)}
        />
      ) : null}
      {changing ? (
        <FieldDialog
          field={changing}
          others={fields}
          taken={new Set()}
          repeat={repeat}
          used={changing.library ? "It stands only in a section of the library, so it can't be removed here. What you change counts in this template only." : used(changing) + " A new name shows everywhere at once."}
          onSave={(field) => {
            setChanging(null);
            run(writeField(editor.state, field));
          }}
          onRemove={
            changing.library
              ? undefined
              : () => {
                  setChanging(null);
                  setRemoving(changing);
                }
          }
          onClose={() => setChanging(null)}
        />
      ) : null}
      <ConfirmDialog
        open={removing !== null}
        title={"Remove “" + (removing?.label ?? "") + "”?"}
        confirmLabel="Remove field"
        danger
        onConfirm={() => {
          if (removing) run(removeField(editor.state, removing.key));
          setRemoving(null);
        }}
        onCancel={() => setRemoving(null)}
      >
        <p>{removing ? used(removing) + " It is taken out everywhere in this text. Documents already made stay as they are, and Undo brings it back." : ""}</p>
      </ConfirmDialog>
    </div>
  );
}
