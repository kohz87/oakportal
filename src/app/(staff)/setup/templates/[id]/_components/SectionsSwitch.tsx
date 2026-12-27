"use client";

import type { Editor } from "@tiptap/react";
import { pieceRows } from "@/components/editor/piece-rows";
import { useSectionsFolded } from "@/components/editor/use-sections-folded";
import { Button } from "@/components/ui";

// Hides the list of sections, so that the paper has the whole width, and shows it again. It stands in the bar at the foot, which follows the page, and is the same button for both, so it keeps the keyboard. A template without sections has nothing to hide.
export function SectionsSwitch({ editor }: { editor: Editor | null }) {
  const [folded, setFolded] = useSectionsFolded();
  if (!editor || editor.isDestroyed || pieceRows(editor.state.doc).length === 0) return null;
  return (
    <Button size="sm" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
      {folded ? "Show sections" : "Hide sections"}
    </Button>
  );
}
