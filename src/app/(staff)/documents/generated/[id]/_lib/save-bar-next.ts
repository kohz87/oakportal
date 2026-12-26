import { createContext, type ReactNode } from "react";

/** The editor on the screen. leave: saves what is not saved yet; true when nothing is left unsaved. */
export type EditorNow = { leave: () => Promise<boolean> };

// What stands beside Save in the bar of an editor, on a page where saving is not the last thing to do (DraftWorkflowDesk), and how that page asks the editor to save first. Null elsewhere.
export const SaveBarNext = createContext<{ buttons: ReactNode; tell: (now: EditorNow | null) => void } | null>(null);
