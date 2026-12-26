"use client";

import type { Transaction } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { useToast } from "@/components/ui";

const KEY = "template-sections";

// Changes made from the list of sections, and what is said about them. run answers whether the text changed: only then may anything say it is done. done says so with an Undo that takes back that change
// and no other.
export function useSectionSteps(editor: Editor) {
  const { toast } = useToast();
  const run = (tr: Transaction | null): boolean => {
    const before = editor.state.doc;
    if (tr) editor.view.dispatch(tr);
    return !editor.state.doc.eq(before);
  };
  const say = (message: string) => toast(message, { key: KEY });
  const done = (message: string) => {
    const after = editor.state.doc;
    const onClick = () => {
      if (editor.state.doc.eq(after)) editor.commands.undo();
      else say("Something else was changed since. Press Undo above the paper until this is back.");
    };
    toast(message, { key: KEY, action: { label: "Undo", onClick } });
  };
  return { run, say, done };
}
