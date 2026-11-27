"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { fitFontSize } from "../_lib/fit-font-size";

// Draw a signature on a canvas, or type a name and render it in a script font. Either way the PNG goes into the hidden
// "signature" field as a data URL. No network call: the form posts normally.
export function SignatureCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [typed, setTyped] = useState("");
  const [dataUrl, setDataUrl] = useState("");
  const drawing = useRef(false);

  function point(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const box = canvas.getBoundingClientRect();
    // The bitmap is 600 wide but shown at the width of the screen, so scale the finger position to bitmap pixels.
    const scaleX = box.width > 0 ? canvas.width / box.width : 1;
    const scaleY = box.height > 0 ? canvas.height / box.height : 1;
    return { x: (event.clientX - box.left) * scaleX, y: (event.clientY - box.top) * scaleY };
  }

  function start(event: ReactPointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawing.current = true;
    const p = point(event);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  }

  function move(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const p = point(event);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#18181b";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    if (canvas) setDataUrl(canvas.toDataURL("image/png"));
  }

  // Drawing and typing make different pictures, so changing the way clears the one not shown.
  function switchMode(next: "draw" | "type") {
    if (next === mode) return;
    setMode(next);
    setTyped("");
    setDataUrl("");
  }

  function clear() {
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, 600, 180);
    setDataUrl("");
    setTyped("");
  }

  function renderTyped(value: string) {
    setTyped(value);
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#18181b";
    // Shrink long names so the whole name stays inside the 600 px bitmap, with a 24 px margin each side.
    const size = fitFontSize((px) => {
      ctx.font = "italic " + px + "px cursive";
      return ctx.measureText(value).width;
    }, canvas.width - 48, 64, 16);
    ctx.font = "italic " + size + "px cursive";
    ctx.textBaseline = "middle";
    ctx.fillText(value, 24, 90);
    setDataUrl(value.trim() ? canvas.toDataURL("image/png") : "");
  }

  return (
    <div className="signature-box">
      <div className="card-h">
        <b>Your signature</b>
        <span className="s">
          <button type="button" className="btn sm" aria-pressed={mode === "draw"} onClick={() => switchMode("draw")}>Draw</button>{" "}
          <button type="button" className="btn sm" aria-pressed={mode === "type"} onClick={() => switchMode("type")}>Type</button>
        </span>
      </div>
      {mode === "draw" ? (
        <canvas
          ref={canvasRef}
          width={600}
          height={180}
          className="esg-sig-canvas"
          role="img"
          aria-label="Signature drawing area. Draw with your finger or mouse, or choose Type to enter your name instead."
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
        />
      ) : (
        <>
          <input
            type="text"
            className="input"
            value={typed}
            onChange={(event) => renderTyped(event.target.value)}
            placeholder="Type your full name"
            aria-label="Type your full name"
            autoComplete="name"
          />
          <span className="esg-sig-typed" aria-hidden="true">
            {/* The preview is the stored image itself, so what is shown is what is signed. */}
            {dataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser, nothing to optimise
              <img src={dataUrl} alt="" className="esg-canvas" />
            ) : (
              "Your signature will look like this"
            )}
          </span>
        </>
      )}
      <button type="button" className="btn sm" onClick={clear}>Clear</button>
      <input type="hidden" name="signature" value={dataUrl} />
    </div>
  );
}
