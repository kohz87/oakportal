"use client";

import { unstable_rethrow } from "next/navigation";
import { useContext, useState, useTransition } from "react";
import type { JSONContent } from "@tiptap/react";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { TemplateVersionContext } from "../_components/template-version-context";
import { saveTemplateAction } from "../actions/save-template-action";
import type { TemplateValues } from "./template-values";

export type TemplatePageInput = { id: string; loaded: TemplateValues; doc: TiptapNode; turned: boolean };

// What the person has changed on a template's page, its details and its text, and its one save: Publish. What is typed while a publish runs stays unpublished.
// sure: publish although automations would stop. turned: what the page shows was not stored as sections yet, so it can be published before anything is changed; leaving the page then loses nothing.
export function useTemplatePage({ id, loaded, doc, turned }: TemplatePageInput) {
  const token = useContext(TemplateVersionContext);
  const [values, setValues] = useState(loaded);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState({ values: JSON.stringify(loaded), text: "" });
  const [isTurned, setTurned] = useState(turned);
  const [state, setState] = useState<TemplateActionState>({});
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(values) !== saved.values || text !== saved.text;
  const publish = (sure: boolean, onDone: (version: number) => void, onRefused: (state: TemplateActionState) => void) => {
    if (pending) return;
    start(async () => {
      let answer: TemplateActionState = { ok: false, error: "Couldn't reach the server. Check your connection and try again." };
      try {
        const contentJson = text || (isTurned ? JSON.stringify(doc) : "");
        answer = await token.save((seenVersion) => saveTemplateAction({ id, ...values, contentJson, seenVersion, ...(sure ? { sure } : {}) }), (done) => done.seen?.version);
      } catch (err) {
        unstable_rethrow(err);
      }
      setState(answer);
      if (!answer.ok || !answer.seen) return onRefused(answer);
      setSaved({ values: JSON.stringify(values), text });
      setTurned(false);
      onDone(answer.seen.version);
    });
  };
  return {
    values,
    set: (changes: Partial<TemplateValues>) => setValues((now) => ({ ...now, ...changes })),
    setText: (json: JSONContent) => setText(JSON.stringify(json)),
    state,
    pending,
    dirty,
    isTurned,
    canPublish: dirty || isTurned,
    version: token.version,
    publish,
  };
}
