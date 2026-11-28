"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { readCssToken } from "@/lib/ui/read-css-token";
import { fitFontSize } from "../_lib/fit-font-size";
import { createRenderTickets } from "../_lib/render-ticket";
import { signatureFontLoaded } from "@/app/(staff)/profile/signature/_lib/signature-font-loaded";

// Draw a signature on a canvas, or type a name and render it in a script font. Either way the PNG goes into the hidden
// "signature" field as a data URL. No network call: the form posts normally.
export function SignatureCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [typed, setTyped] = useState("");
  const [dataUrl, setDataUrl] = useState("");
  const [fontError, setFontError] = useState("");
  const drawing = useRef(false);
  const inked = useRef(false); // true once a pointer move has drawn a real stroke
  const fontProbe = useRef<HTMLSpanElement>(null);
  const tickets = useRef(createRenderTickets());

  // SignForm puts back the signature typed before a failed attempt reloaded the page.
  useEffect(() => {
    function restore(event: Event) {
      const url = (event as CustomEvent<string>).detail;
      if (typeof url !== "string" || !url.startsWith("data:image/png;base64,")) return;
      setDataUrl(url);
      const image = new Image();
      image.onload = () => canvasRef.current?.getContext("2d")?.drawImage(image, 0, 0, 600, 180);
      image.src = url;
    }
    window.addEventListener("oak-sign-restore", restore);
    return () => window.removeEventListener("oak-sign-restore", restore);
  }, []);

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
    inked.current = false;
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
    ctx.strokeStyle = readCssToken("--sig-ink");
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    inked.current = true;
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    // A tap with no movement draws nothing, so it must not set the value.
    if (canvas && inked.current) setDataUrl(canvas.toDataURL("image/png"));
  }

  // Drawing and typing make different pictures, so changing the way clears the one not shown.
  function switchMode(next: "draw" | "type") {
    if (next === mode) return;
    tickets.current.cancel();
    setMode(next);
    setTyped("");
    setDataUrl("");
    setFontError("");
  }

  function clear() {
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, 600, 180);
    tickets.current.cancel();
    setDataUrl("");
    setTyped("");
    setFontError("");
  }

  // The typed name is drawn in the same self-hosted script face as the staff signature. It waits for the real font, so a
  // signature is never stored in a fallback typeface; a newer keystroke makes an older render give way.
  async function renderTyped(value: string) {
    setTyped(value);
    const ticket = tickets.current.take();
    if (!value.trim()) {
      setDataUrl("");
      return;
    }
    const family = fontProbe.current ? getComputedStyle(fontProbe.current).fontFamily : "cursive";
    const loaded = await signatureFontLoaded(family);
    if (!tickets.current.isCurrent(ticket)) return;
    if (!loaded) {
      setDataUrl("");
      setFontError("The signature font did not load; reload the page, or draw your signature instead.");
      return;
    }
    setFontError("");
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = readCssToken("--sig-ink-typed");
    // Shrink long names so the whole name stays inside the 600 px bitmap, with a 24 px margin each side.
    const size = fitFontSize((px) => {
      ctx.font = px + "px " + family;
      return ctx.measureText(value).width;
    }, canvas.width - 48, 90, 24);
    ctx.font = size + "px " + family;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(value, canvas.width / 2, 90);
    setDataUrl(canvas.toDataURL("image/png"));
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
            maxLength={80}
            aria-label="Type your full name"
            autoComplete="name"
          />
          <span ref={fontProbe} className="sig" hidden aria-hidden="true" />
          {fontError ? <p className="form-error full" role="alert">{fontError}</p> : null}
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
