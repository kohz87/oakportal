"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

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
    ctx.font = "italic 64px cursive";
    ctx.textBaseline = "middle";
    ctx.fillText(value, 24, 90);
    setDataUrl(value.trim() ? canvas.toDataURL("image/png") : "");
  }

  return (
    <div className="signature-box">
      <div className="card-h">
        <b>Your signature</b>
        <span className="s">
          <button type="button" className="btn sm" aria-pressed={mode === "draw"} onClick={() => setMode("draw")}>Draw</button>{" "}
          <button type="button" className="btn sm" aria-pressed={mode === "type"} onClick={() => setMode("type")}>Type</button>
        </span>
      </div>
      {mode === "draw" ? (
        <canvas
          ref={canvasRef}
          width={600}
          height={180}
          className="esg-sig-canvas"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
        />
      ) : (
        <input
          type="text"
          className="input"
          value={typed}
          onChange={(event) => renderTyped(event.target.value)}
          placeholder="Type your full name"
          aria-label="Type your full name"
        />
      )}
      <button type="button" className="btn sm" onClick={clear}>Clear</button>
      <input type="hidden" name="signature" value={dataUrl} />
    </div>
  );
}
