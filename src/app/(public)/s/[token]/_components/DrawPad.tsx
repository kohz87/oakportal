"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { readCssToken } from "@/lib/ui/read-css-token";
import { checkSignaturePng } from "../_lib/check-signature-png";
import { countInk } from "../_lib/count-ink";
import { drawStrokes } from "../_lib/draw-strokes";
import type { SignatureKind } from "../_lib/signing-model";

type Point = { x: number; y: number };

// A pad to draw a signature or initials with a finger or a mouse. Each finished stroke, undo and clear report the picture as it
// stands: empty until there is enough ink to be a signature.
export function DrawPad({ kind, onPicture }: { kind: SignatureKind; onPicture(dataUrl: string): void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const stroke = useRef<Point[] | undefined>(undefined);
  const [strokeCount, setStrokeCount] = useState(0);
  const [hint, setHint] = useState(false);

  // The pad's bitmap is 600 wide but shown at the width of the screen, so the pointer is scaled to bitmap pixels.
  function point(event: ReactPointerEvent<HTMLCanvasElement>): Point {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const box = canvas.getBoundingClientRect();
    const scaleX = box.width > 0 ? canvas.width / box.width : 1;
    const scaleY = box.height > 0 ? canvas.height / box.height : 1;
    return { x: (event.clientX - box.left) * scaleX, y: (event.clientY - box.top) * scaleY };
  }

  function redraw(current: Point[] | undefined) {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    drawStrokes(context, current ? [...strokes.current, current] : strokes.current, readCssToken("--sig-ink"));
  }

  // Reports the picture after a change: nothing when the ink is too little, and nothing when the picture is refused.
  function commit() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    redraw(undefined);
    const url = canvas.toDataURL("image/png");
    const ink = countInk(context.getImageData(0, 0, canvas.width, canvas.height).data);
    const enough = ink >= 30;
    const picture = enough && !checkSignaturePng(url) ? url : "";
    // A drawing is not a form field, so the dialog is told, and asks before closing throws it away.
    if (picture) markDialogDirty(canvas);
    onPicture(picture);
    setHint(strokes.current.length > 0 && !enough);
    setStrokeCount(strokes.current.length);
  }

  function onDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = [point(event)];
  }

  function onMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!stroke.current) return;
    stroke.current.push(point(event));
    redraw(stroke.current);
  }

  function onUp() {
    const finished = stroke.current;
    stroke.current = undefined;
    // A press with no movement is one point: it draws nothing and changes nothing.
    if (finished && finished.length >= 2) strokes.current.push(finished);
    commit();
  }

  function undo() {
    strokes.current.pop();
    commit();
  }

  function clear() {
    strokes.current = [];
    commit();
  }

  const what = kind === "initials" ? "Initials" : "Signature";
  return (
    <div className="sgn-draw">
      <canvas
        ref={canvasRef}
        className="sgn-pad"
        width={600}
        height={180}
        role="img"
        aria-label={what + " drawing area. Draw with your finger or mouse, or choose Type or Upload instead."}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <div className="acts">
        <Button size="sm" disabled={strokeCount === 0} onClick={undo}>
          Undo
        </Button>
        <Button size="sm" disabled={strokeCount === 0} onClick={clear}>
          Clear
        </Button>
      </div>
      {hint ? <p className="foot-note">Draw a little more.</p> : null}
    </div>
  );
}
