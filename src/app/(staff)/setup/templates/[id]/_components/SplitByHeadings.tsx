"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { replaceSection } from "@/components/editor/replace-section";
import { ConfirmDialog } from "@/components/ui";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";

// "Split at its headings", for a section with headings in it: shows the sections it would make, and makes them only when asked. The words are not changed.
export function SplitByHeadings({ editor, id, parts }: { editor: Editor; id: string; parts: readonly SectionNode[] }) {
  const [isAsking, setAsking] = useState(false);
  return (
    <>
      <button type="button" className="secs-link" onClick={() => setAsking(true)}>Split at its headings</button>
      <ConfirmDialog
        open={isAsking}
        title="Split at its headings"
        confirmLabel={"Make " + parts.length + " sections"}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          const tr = replaceSection(editor.state, id, parts);
          if (tr) editor.view.dispatch(tr);
          setAsking(false);
        }}
      >
        <p>It becomes these sections. They print the same as now, and each can then be switched off or moved.</p>
        <ol className="tpl-sec-names">
          {parts.map((part) => (
            <li key={part.attrs.id}>{part.attrs.title}</li>
          ))}
        </ol>
      </ConfirmDialog>
    </>
  );
}
