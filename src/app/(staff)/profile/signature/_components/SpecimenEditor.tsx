"use client";

import { useActionState, useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { Button } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { readCssToken } from "@/lib/ui/read-css-token";
import type { SpecimenKind } from "@/server/profile/schemas";
import type { ActionResult } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { saveSpecimenAction } from "../actions/save-specimen-action";
import { drawImageOnPad } from "../_lib/draw-image-on-pad";

// The pad is drawn at twice its size, so it stays sharp when the card is wide or the screen is dense; it is shown at most twice its nominal width.
const PAD_SCALE = 2;

export interface SpecimenEditorProps {
  kind: SpecimenKind;
  /** Draw on the pad with a mouse or finger, or choose a PNG that is shown on the pad before it is saved. */
  mode: "draw" | "upload";
  width: number;
  height: number;
  label: string;
  /** Tells the page whether something here is drawn or chosen but not saved yet. */
  onDirtyChange?: (dirty: boolean) => void;
}

// A pad to draw on, or a PNG to upload onto it. Save posts the pad as a PNG data URL, and the pad empties once it is saved.
export function SpecimenEditor({ kind, mode, width, height, label, onDirtyChange }: SpecimenEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const drawing = useRef(false);
  const [dataUrl, setDataUrl] = useState("");
  const [problem, setProblem] = useState("");
  const [state, action, pending] = useActionState(async (previous: ActionResult | null, formData: FormData) => {
    const result = await saveSpecimenAction(previous, formData);
    if (result.ok) wipe();
    return result;
  }, null);
  useSavedToast(state, kind === "signature" ? "Signature saved" : "Initials saved", formRef);
  useEffect(() => onDirtyChange?.(dataUrl !== ""), [dataUrl, onDirtyChange]);

  function wipe() {
    canvasRef.current?.getContext("2d")?.clearRect(0, 0, width * PAD_SCALE, height * PAD_SCALE);
    setDataUrl("");
    setProblem("");
  }

  function position(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) * canvas.width) / box.width, y: ((event.clientY - box.top) * canvas.height) / box.height };
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (mode !== "draw") return;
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
    context.lineWidth = 2.5 * PAD_SCALE;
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
    setProblem("");
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !canvasRef.current) return;
    try {
      setDataUrl(await drawImageOnPad(canvasRef.current, file));
      setProblem("");
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "The image could not be read.");
    }
  }

  return (
    <form
      ref={formRef}
      action={action}
      className="spec-form"
      onSubmit={(event) => {
        if (dataUrl !== "") return;
        event.preventDefault();
        setProblem(mode === "draw" ? "Draw your " + label + " in the box first." : "Choose a PNG of your " + label + " first.");
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="dataUrl" value={dataUrl} />
      <canvas
        ref={canvasRef}
        className={mode === "draw" ? "spec-pad" : "spec-pad spec-pad-view"}
        style={{ maxWidth: width * 2 }}
        width={width * PAD_SCALE}
        height={height * PAD_SCALE}
        aria-label={mode === "draw" ? "Draw your " + label + " here" : "Your chosen image, before it is saved"}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
      />
      <p className="foot-note">
        {mode === "draw"
          ? "Sign inside the box with your mouse or finger. Choose Save to keep it; leaving first discards the drawing."
          : "Choose a PNG image. It shows in the box so you can check it before you save."}
      </p>
      <div className="spec-actions">
        {mode === "upload" ? (
          <label className="btn">
            Choose PNG
            <input type="file" accept="image/png" className="spec-file" onChange={upload} />
          </label>
        ) : null}
        <Button onClick={wipe} disabled={dataUrl === ""}>
          Clear
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving..." : "Save " + label}
        </Button>
      </div>
      {problem ? (
        <p className="form-error full" role="alert">
          {problem}
        </p>
      ) : null}
      <FormError state={state} />
    </form>
  );
}
