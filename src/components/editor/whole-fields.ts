import { combineTransactionSteps, Extension, getChangedRanges } from "@tiptap/core";
import type { Mark } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { isHistoryTransaction } from "@tiptap/pm/history";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { fieldLink } from "@/lib/templates/field-link";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";

const TOKEN = /\{\{[^{}\n]*\}\}/g;

// Keeps a {{field}} that comes into a text, typed, pasted or dropped, in one piece, and out of web links made from its own letters: the link of the editor takes "company.name" for an address, and other programs do too (field-link.ts). In a made document one that
// comes from outside becomes the field when the document has it; any other stays the words it is, and is named beside what is missing (list-gaps.ts).
export const WholeFields = Extension.create({
  name: "wholeFields",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        appendTransaction: (transactions, before, now) => {
          if (!transactions.some((one) => one.docChanged) || transactions.some(isHistoryTransaction)) return null;
          const ranges = getChangedRanges(combineTransactionSteps(before.doc, [...transactions])).map(({ newRange }) => newRange);
          const live = now.doc.attrs.live as LiveState | null | undefined;
          const isBrought = transactions.some((one) => one.getMeta("paste") || ["paste", "drop"].includes(String(one.getMeta("uiEvent"))));
          const wrong: { from: number; to: number; marks: readonly Mark[]; key: string | null }[] = [];
          now.doc.descendants((node, pos) => {
            const isIn = ranges.some(({ from, to }) => from <= pos + node.nodeSize && to >= pos);
            if (!isIn || !node.isTextblock) return isIn;
            for (const { 0: token, index } of node.textBetween(0, node.content.size, "", "\n").matchAll(TOKEN)) {
              const [from, to] = [pos + 1 + index, pos + 1 + index + token.length];
              if (!ranges.some((range) => range.from <= to && range.to >= from)) continue;
              const looks: { at: number; marks: readonly Mark[]; words: string }[] = [];
              node.forEach((one, offset) => void (pos + 1 + offset < to && pos + 1 + offset + one.nodeSize > from && looks.push({ at: pos + 1 + offset, marks: one.marks, words: node.textBetween(Math.max(offset, from - pos - 1), Math.min(offset + one.nodeSize, to - pos - 1)) })));
              const name = from + Math.max(2, token.search(/[^{\s]/));
              const look = looks.findLast(({ at }) => at <= name)!;
              const link = fieldLink([look, ...looks].map(({ marks, words }) => ({ words, link: marks.find(({ type }) => type.name === "link") })), token.slice(2, -2), ({ attrs }) => attrs.href);
              const marks = [...look.marks.filter(({ type }) => type.name !== "link"), ...(link ? [link] : [])];
              const [field] = live && isBrought ? token.matchAll(FIELD_TOKEN) : [];
              const key = field && readLiveField(live!, { key: field[1]!, person: null }) ? field[1]! : null;
              if (key || looks.length > 1 || looks[0]!.marks.length !== marks.length) wrong.push({ from, to, marks, key });
            }
            return false;
          });
          if (wrong.length === 0) return null;
          const { tr } = now;
          // From the end, so that the places before stay right.
          for (const { from, to, marks, key } of wrong.reverse()) {
            if (key) tr.replaceWith(from, to, now.schema.nodes[OAK_FIELD]!.create({ key, person: null }, null, marks));
            else {
              tr.removeMark(from, to);
              for (const mark of marks) tr.addMark(from, to, mark);
            }
          }
          return tr.setMeta("preventAutolink", true);
        },
      }),
    ];
  },
});
