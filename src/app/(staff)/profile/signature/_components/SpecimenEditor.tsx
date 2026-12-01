"use client";

import { useActionState, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { Button } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { readCssToken } from "@/lib/ui/read-css-token";
import type { SpecimenKind } from "@/server/profile/schemas";
import { FormError } from "../../../_shared/FormError";
import { saveSpecimenAction } from "../actions/save-specimen-action";
import { drawImageOnPad } from "../_lib/draw-image-on-pad";

export interface SpecimenEditorProps {
  kind: SpecimenKind;
  width: number;
  height: number;
  label: string;
}

// A pad to draw on, or a PNG to upload onto it. Save posts the pad as a PNG data URL.
export function SpecimenEditor({ kind, width, height, label }: SpecimenEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [dataUrl, setDataUrl] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [state, action, pending] = useActionState(saveSpecimenAction, null);
  useSavedToast(state, kind === "signature" ? "Signature saved" : "Initials saved");

  function position(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) * canvas.width) / box.width, y: ((event.clientY - box.top) * canvas.height) / box.height };
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    const point = position(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const point = position(event);
    context.lineWidth = 2.5;
    context.lineCap = "round";
    context.strokeStyle = readCssToken("--sig-ink");
    context.lineTo(point.x, point.y);
    context.stroke();
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    drawing.current = false;
    markDialogDirty(event.currentTarget);
    setDataUrl(event.currentTarget.toDataURL("image/png"));
  }

  function clear() {
    canvasRef.current?.getContext("2d")?.clearRect(0, 0, width, height);
    setDataUrl("");
    setUploadError("");
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !canvasRef.current) return;
    try {
      setDataUrl(await drawImageOnPad(canvasRef.current, file));
      setUploadError("");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "The image could not be read.");
    }
  }

  return (
    <form action={action} className="spec-form">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="dataUrl" value={dataUrl} />
      <canvas
        ref={canvasRef}
        className="spec-pad"
        width={width}
        height={height}
        aria-label={"Draw your " + label + " here"}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
      />
      <div className="spec-actions">
        <label className="btn">
          Upload PNG
          <input type="file" accept="image/png" className="spec-file" onChange={upload} />
        </label>
        <Button onClick={clear}>Clear</Button>
        <Button type="submit" variant="primary" disabled={pending || dataUrl === ""}>
          {pending ? "Saving..." : "Save " + label}
        </Button>
      </div>
      {uploadError ? <p className="form-error full" role="alert">{uploadError}</p> : null}
      <FormError state={state} />
    </form>
  );
}
