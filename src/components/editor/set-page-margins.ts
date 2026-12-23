import type { Editor } from "@tiptap/core";
import { ownMarginsSchema } from "@/lib/templates/margins/page-margins-schema";
import type { PageMargins } from "@/lib/templates/template-page-css";

// Gives the whole template page margins of its own, or with null the workspace's again, as one step for Undo. Each is kept to a hundredth of a millimetre, for the workspace's own may be finer. Margins no page can have change nothing.
export function setPageMargins(editor: Editor, margins: PageMargins | null): void {
  const mm = (side: number) => Math.round(side * 100) / 100;
  const own = margins && { top: mm(margins.top), right: mm(margins.right), bottom: mm(margins.bottom), left: mm(margins.left) };
  if (own === null || ownMarginsSchema.safeParse(own).success) editor.view.dispatch(editor.state.tr.setDocAttribute("margins", own));
}
