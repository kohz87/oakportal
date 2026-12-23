import type { Editor } from "@tiptap/core";
import { ownMarginsSchema } from "@/lib/templates/margins/page-margins-schema";
import type { PageMargins } from "@/lib/templates/template-page-css";

// Gives the whole template page margins of its own, or with null the workspace's again, as one step for Undo. Margins no page can have change nothing.
export function setPageMargins(editor: Editor, margins: PageMargins | null): void {
  if (margins === null || ownMarginsSchema.safeParse(margins).success) editor.view.dispatch(editor.state.tr.setDocAttribute("margins", margins));
}
