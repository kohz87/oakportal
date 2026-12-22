import { useRef } from "react";
import { Button, Card, Field, TextInput } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import type { FieldSetup } from "../_lib/field-setup";
import { HtmlOrSourceEditor } from "./HtmlOrSourceEditor";

type FaqItem = FieldSetup["info"]["faq"]["items"][number];

export interface FaqItemsEditorProps {
  items: FaqItem[];
  onItems: (items: FaqItem[]) => void;
}

// The questions of an FAQ block (its main header is the question's label, edited on the General tab): one card per item with its header, its answer and Move up, Move down and Remove. An FAQ
// keeps at least one item, so the last one cannot be removed. Each item keeps its id when it is edited or moved.
export function FaqItemsEditor({ items, onItems }: FaqItemsEditorProps) {
  const last = items.length - 1;
  const root = useRef<HTMLDivElement>(null);
  // Move, Remove and Add are plain buttons, which send no input event, so the drawer is told here.
  const change = (next: FaqItem[]) => {
    onItems(next);
    if (root.current) markDialogDirty(root.current);
  };

  const move = (index: number, to: number) => {
    const next = [...items];
    [next[index], next[to]] = [next[to], next[index]];
    change(next);
  };

  return (
    <div className="stack" ref={root}>
      {items.map((item, index) => (
        <Card key={item.id} title={`Item ${index + 1}`}>
          <div className="stack">
            <Field label="Question">
              <TextInput
                maxLength={200}
                value={item.header}
                onChange={(event) => onItems(items.map((other) => (other.id === item.id ? { ...other, header: event.target.value } : other)))}
              />
            </Field>
            <div className="field">
              <span>Answer</span>
              <HtmlOrSourceEditor
                key={item.id}
                label={`Answer to item ${index + 1}`}
                value={item.bodyHtml}
                onChange={(html) => onItems(items.map((other) => (other.id === item.id ? { ...other, bodyHtml: html } : other)))}
              />
            </div>
            <div className="acts">
              <Button size="sm" disabled={index === 0} onClick={() => move(index, index - 1)}>
                Move up
              </Button>
              <Button size="sm" disabled={index === last} onClick={() => move(index, index + 1)}>
                Move down
              </Button>
              <Button size="sm" variant="danger" disabled={items.length === 1} onClick={() => change(items.filter((other) => other.id !== item.id))}>
                Remove
              </Button>
            </div>
          </div>
        </Card>
      ))}
      <div>
        <Button
          icon="plus"
          onClick={() =>
            change([...items, { id: globalThis.crypto.randomUUID(), header: `Question ${items.length + 1}`, bodyHtml: "<p>Answer the question here.</p>" }])
          }
        >
          Add item
        </Button>
      </div>
    </div>
  );
}
