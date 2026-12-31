import { Extension } from "@tiptap/core";
import { indentParagraphs } from "./indent-paragraphs";

// Ctrl+] moves the selected paragraphs one step further in and Ctrl+[ one step out (Cmd on a Mac), in every editor. The Tab key stays free, for it moves the keyboard on.
// The keys are kept also when nothing can move: on a Mac the browser would go a page back.
export const IndentKeys = Extension.create({
  name: "indentKeys",
  addKeyboardShortcuts() {
    const move = (way: "more" | "less") => () => {
      indentParagraphs(this.editor, way);
      return true;
    };
    return { "Mod-]": move("more"), "Mod-[": move("less") };
  },
});
