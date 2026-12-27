"use client";

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { EditorContent, type Editor } from "@tiptap/react";
import { cx } from "@/components/ui/cx";
import { htmlBand } from "@/lib/pdf/html-band";
import { bandFont } from "@/lib/templates/letter/band-font";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { letterVars } from "@/lib/templates/letter/letter-vars";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import type { Paper } from "@/lib/templates/margins/paper";
import { printedTextWidth } from "@/lib/templates/sheets/printed-text-width";
import { sheetBox } from "@/lib/templates/sheets/sheet-box";
import type { PrintedCopy } from "@/lib/templates/sheets/sheet-types";
import type { SeenZoom, SheetZoom } from "@/lib/templates/sheets/sheet-zoom";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { runSheets, type RunningSheets, type SheetSetting } from "./run-sheets";
import { useBandRooms } from "./use-band-rooms";

export interface SheetPaperProps {
  editor: Editor | null;
  /** The page it prints on. */
  paper: Paper;
  /** The font and spacing of the document, null for the default. */
  letter: PageLetter | null;
  /** The page margins it has of its own, null for those of the paper. */
  margins: PageMargins | null;
  /** The document as it prints now. printsFollowing: whether a paragraph takes the size of its words there. */
  copy: (printsFollowing: boolean) => Promise<PrintedCopy>;
  /** What that depends on: another of these, and the pages are looked at again. */
  follows: readonly unknown[];
  /** How large somebody wants the pages; 100% where nobody can choose. They are never wider than their place. */
  zoom?: SheetZoom;
  /** Told how large they are, whenever that changes. */
  onSeen?: (seen: SeenZoom) => void;
  className?: string;
  /** What stands above the text on the first page. */
  children?: ReactNode;
}

// The text of an editor on the sheets it prints on: whole pages under each other, each with its margins and the letterhead, that part where the pages of the PDF do (run-sheets.ts). It stays one text to type in.
export function SheetPaper({ editor, paper, letter, margins, copy, follows, zoom = 1, onSeen, className, children }: SheetPaperProps) {
  const name = useId().replace(/[^a-z0-9]/gi, "");
  const parts = useRef<{ room: HTMLDivElement | null; paper: HTMLDivElement | null; layer: HTMLDivElement | null; style: HTMLStyleElement | null }>({ room: null, paper: null, layer: null, style: null });
  const bandKey = bandFont(letter ?? "gelasio", paper.oldBands === true);
  const font = bandKey ? { stack: DOCUMENT_FONTS[bandKey].stack, css: "" } : null;
  const band = (html: string | undefined) => (html ? htmlBand(html, paper.oldBands ? null : paper.margins, font) : "");
  const [header, footer] = [band(paper.letterhead?.header), band(paper.letterhead?.footer)];
  const text = { ...(margins ?? paper.margins) };
  const rooms = useBandRooms(margins ? header : "", margins ? footer : "", sheetBox({ pageSize: paper.pageSize, own: false, textWidthMm: 0 }).width);
  // As in Word, a letterhead that reaches further down than a margin of the document's own moves the text (html-to-pdf.ts).
  if (margins) Object.assign(text, { top: Math.max(text.top, rooms.top), bottom: Math.max(text.bottom, rooms.bottom) });
  const textWidthMm = printedTextWidth(paper.pageSize, text, letter ?? "gelasio");
  const box = sheetBox({ pageSize: paper.pageSize, margins: text, own: margins !== null, textWidthMm });
  const setting = useRef<SheetSetting | null>(null);
  const running = useRef<RunningSheets | null>(null);
  useEffect(() => {
    setting.current = { box, own: margins, textWidthMm, header, footer, copy, zoom, onSeen };
  });
  useEffect(() => {
    const { room, paper: sheet, layer, style } = parts.current;
    if (!editor || editor.isDestroyed || !room || !sheet || !layer || !style) return;
    const sheets = runSheets(editor, { name, room, paper: sheet, layer, style }, () => setting.current!);
    running.current = sheets;
    return () => {
      running.current = null;
      sheets.destroy();
    };
  }, [editor, name]);
  useEffect(() => running.current?.resize(), [zoom]);
  // The text itself, what it prints beside it, and the page: each moves the breaks. The first look is made at the start.
  const inputs = [editor?.state.doc, JSON.stringify(box), header, footer, ...follows];
  const seen = useRef<readonly unknown[]>([]);
  useEffect(() => {
    if (seen.current.length === inputs.length && inputs.every((one, index) => Object.is(one, seen.current[index]))) return;
    seen.current = inputs;
    running.current?.follow();
  });
  const vars = { ...letterVars(letter), "--sheet-width": box.width + "px", "--sheet-height": box.height + "px", "--sheet-top": box.top + "px", "--sheet-left": box.left + "px", "--sheet-text": box.textWidth + "px" } as CSSProperties;
  return (
    <div className="oak-sheets-room" ref={(element) => void (parts.current.room = element)}>
      <style ref={(element) => void (parts.current.style = element)} />
      <div className={cx("tpl-paper oak-paper", className)} data-sheets={name} style={vars} ref={(element) => void (parts.current.paper = element)}>
        <div className="oak-sheets" aria-hidden="true" ref={(element) => void (parts.current.layer = element)}>
          <div className="oak-sheet" style={{ top: 0, height: box.height }} />
        </div>
        {children}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
