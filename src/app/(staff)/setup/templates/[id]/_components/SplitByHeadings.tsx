"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { Fragment } from "@tiptap/pm/model";
import { putCursorIn } from "@/components/editor/put-cursor-in";
import { Button, ConfirmDialog } from "@/components/ui";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { splitByHeadings } from "@/lib/templates/sections/split-by-headings";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// "Turn headings into sections": shows the sections it would make, and makes them only when asked. The text is not changed.
export function SplitByHeadings({ editor }: { editor: Editor }) {
  const [proposal, setProposal] = useState<SectionNode[] | "none" | null>(null);
  const sections = Array.isArray(proposal) ? proposal : [];
  const apply = () => {
    const { state, schema } = editor;
    const nodes = Fragment.fromArray(sections.map((section) => schema.nodeFromJSON(section)));
    editor.view.dispatch(putCursorIn(state.tr.replaceWith(0, state.doc.content.size, nodes), 0));
    setProposal(null);
  };
  return (
    <>
      <Button onClick={() => setProposal(splitByHeadings(editor.getJSON() as TiptapNode, newSectionId) ?? "none")}>Turn headings into sections</Button>
      <ConfirmDialog
        open={proposal !== null}
        title="Turn headings into sections"
        confirmLabel={"Make " + sections.length + " sections"}
        confirmHidden={sections.length === 0}
        cancelLabel={sections.length === 0 ? "Close" : "Cancel"}
        onCancel={() => setProposal(null)}
        onConfirm={apply}
      >
        {sections.length === 0 ? (
          <p>There are no headings to cut at. Give the parts a heading first, or use Add section.</p>
        ) : (
          <>
            <p>The template would have these sections. All start as required, so it prints the same as now. Nothing is stored until you save.</p>
            <ol className="tpl-sec-names">
              {sections.map((section) => (
                <li key={section.attrs.id}>{section.attrs.title}</li>
              ))}
            </ol>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
