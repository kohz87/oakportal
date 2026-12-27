"use client";

import { useKeptChoice } from "@/components/ui/use-kept-choice";
import { isSheetZoom } from "@/lib/templates/sheets/is-sheet-zoom";
import type { SheetZoom } from "@/lib/templates/sheets/sheet-zoom";

// How large somebody wants the pages in the editors of templates and sections: 100% until they choose, then what they chose.
export function useSheetZoom(): [SheetZoom, (next: SheetZoom) => void] {
  return useKeptChoice<SheetZoom>("oakportal.editor.zoom", 1, isSheetZoom);
}
