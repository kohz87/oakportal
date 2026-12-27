import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { DecorationSet } from "@tiptap/pm/view";
import { stepOverRoom } from "./step-over-room";

declare module "@tiptap/core" {
  interface Storage {
    sheetRooms: { follows: boolean };
  }
}

// A transaction with this key and a DecorationSet puts the rooms before the pages in the text.
export const SHEET_ROOMS = new PluginKey<DecorationSet>("sheetRooms");

// Holds the rooms that part the text into sheets (run-sheets.ts). They are only drawn: never in the text, in what is stored or in Undo. While somebody types they stay with their words until the new ones are known.
export const SheetRooms = Extension.create<{ follows: boolean }, { follows: boolean }>({
  name: "sheetRooms",
  // Whether a paragraph takes the size of its words where this text prints (letter-rule.ts).
  addOptions: () => ({ follows: true }),
  addStorage() {
    return { follows: this.options.follows };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: SHEET_ROOMS,
        state: { init: () => DecorationSet.empty, apply: (tr, now) => (tr.getMeta(SHEET_ROOMS) as DecorationSet | undefined) ?? now.map(tr.mapping, tr.doc) },
        props: {
          decorations: (state) => SHEET_ROOMS.getState(state),
          handleKeyDown: (view, event) => {
            if ((event.key !== "ArrowUp" && event.key !== "ArrowDown") || event.ctrlKey || event.metaKey || event.altKey) return false;
            return stepOverRoom(view, event.key === "ArrowUp" ? "up" : "down", event.shiftKey);
          },
        },
      }),
    ];
  },
});
