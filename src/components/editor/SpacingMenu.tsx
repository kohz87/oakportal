"use client";

import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import { TabStopsBox } from "./TabStopsBox";
import { useCallback, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Icon } from "@/components/ui";
import { LineSelect } from "./LineSelect";
import { PointsBox } from "./PointsBox";
import { selectionLook } from "./selection-look";
import { setParagraphLook } from "./set-paragraph-look";

const HEIGHTS = [1, 1.15, 1.25, 1.5, 1.75, 2, 2.5, 3];

// The spacing and lines of the selected paragraphs: the space above and under them, the height of their lines, a line to sign or part the text with, and the stops its tabs go to.
export function SpacingMenu({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => {
    // A box that goes with the menu never hears that it was left, and what was typed in it would be lost.
    const typing = document.activeElement;
    if (typing instanceof HTMLInputElement && box.current?.contains(typing)) typing.blur();
    setOpen(false);
  }, []);
  useDismiss(box, open, close);
  const look = selectionLook(editor.state);
  const { line } = look;
  const times = line && line !== "default" && line.kind === "times" ? line.value : null;
  const height = line === null ? "mixed" : line === "default" ? "" : times ? String(times) : "points";
  return (
    <span className="tpl-pop-anchor" ref={box}>
      <button type="button" className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        Spacing
        <Icon name="down" size={14} />
      </button>
      {open ? (
        <span className="pop tpl-pop-list tpl-space" role="group" aria-label="Spacing">
          <PointsBox label="Space before (pt)" value={look.before} onPick={(before) => setParagraphLook(editor, { before })} />
          <PointsBox label="Space after (pt)" value={look.after} onPick={(after) => setParagraphLook(editor, { after })} />
          <label className="tpl-space-row">
            <span>Line height</span>
            <select className="input" value={height} onChange={(event) => setParagraphLook(editor, { line: event.target.value ? { kind: "times", value: Number(event.target.value) } : undefined })}>
              <option value="">Template</option>
              {[...new Set([...HEIGHTS, ...(times ? [times] : [])])].sort((a, b) => a - b).map((one) => (
                <option key={one} value={String(one)}>
                  {one}
                </option>
              ))}
              {height === "points" && line && line !== "default" ? (
                <option value="points" disabled>
                  {line.value + " pt"}
                </option>
              ) : null}
              {height === "mixed" ? (
                <option value="mixed" disabled>
                  Mixed
                </option>
              ) : null}
            </select>
          </label>
          <LineSelect label="Line above" value={look.over} onPick={(over) => setParagraphLook(editor, { over })} />
          <LineSelect label="Line under" value={look.under} onPick={(under) => setParagraphLook(editor, { under })} />
          <TabStopsBox value={look.tabs} onPick={(tabs) => setParagraphLook(editor, { tabs })} />
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              setOpen(false);
              editor.chain().focus().insertContent({ type: OAK_TAB }).run();
            }}
          >
            Insert tab
          </button>
          <button type="button" className="btn sm" onClick={() => setParagraphLook(editor, null)}>
            Template default
          </button>
        </span>
      ) : null}
    </span>
  );
}
