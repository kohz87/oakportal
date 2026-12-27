import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { ownValue } from "@/lib/own-value";
import { OAK_FIELD, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";

export type LiveProblems = Readonly<Record<string, string>>;

// What is wrong with the values of a document that is not made yet, by key; for an answer about a listed person the list, the person and the question, a line each. The page round the editor tells it, as a step
// that changes nothing.
export const LIVE_PROBLEMS = new PluginKey<LiveProblems>("liveProblems");

// Shows a value that can't be used as a blank is shown, with why in its tooltip: words typed before the template asked for a date, say. They stay on the page until somebody changes them.
export function liveProblems(): Plugin<LiveProblems> {
  return new Plugin<LiveProblems>({
    key: LIVE_PROBLEMS,
    state: { init: () => ({}), apply: (tr, was) => (tr.getMeta(LIVE_PROBLEMS) as LiveProblems | undefined) ?? was },
    props: {
      decorations: (state) => {
        const problems = LIVE_PROBLEMS.getState(state) ?? {};
        const live = state.doc.attrs.live as LiveState | null;
        if (!live || Object.keys(problems).length === 0) return null;
        const found: Decoration[] = [];
        state.doc.descendants((node, pos) => {
          if (node.type.name !== OAK_FIELD) return;
          const { key, person } = node.attrs as FieldAttrs;
          const problem = ownValue(problems, person ? [person.list, personRecordKey(person.key), key.replace(/^item\./, "")].join("\n") : key);
          if (problem && readLiveField(live, node.attrs as FieldAttrs)?.value.trim()) found.push(Decoration.node(pos, pos + node.nodeSize, { class: "oak-field-blank", title: problem }));
        });
        return DecorationSet.create(state.doc, found);
      },
    },
  });
}
