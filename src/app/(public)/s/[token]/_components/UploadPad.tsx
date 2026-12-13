"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { createRenderTickets } from "../_lib/render-ticket";
import type { SignatureKind } from "../_lib/signing-model";
import { uploadSignatureImage } from "../_lib/upload-signature-image";

// Choose a PNG or JPEG picture of a signature. It is fitted to the box and shown exactly as it will be used.
export function UploadPad({ kind, onPicture }: { kind: SignatureKind; onPicture(dataUrl: string): void }) {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [tickets] = useState(createRenderTickets);

  // Leaving the pad drops a picture still being read, so it cannot replace one made another way.
  useEffect(() => () => tickets.cancel(), [tickets]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    const ticket = tickets.take();
    setPreview("");
    setError("");
    onPicture("");
    if (!file) return;
    try {
      const url = await uploadSignatureImage(file);
      if (!tickets.isCurrent(ticket)) return;
      setPreview(url);
      markDialogDirty(input);
      onPicture(url);
    } catch (problem) {
      if (!tickets.isCurrent(ticket)) return;
      setError(problem instanceof Error ? problem.message : "This image could not be read.");
    }
  }

  return (
    <div className="sgn-upload">
      <label>
        Choose a PNG or JPEG image
        <input className="input" type="file" accept="image/png,image/jpeg" onChange={choose} />
      </label>
      <p className="foot-note">A white background is removed. The preview shows what will be used.</p>
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser
        <img className="sgn-pic" src={preview} alt={kind === "initials" ? "Your initials, from the picture" : "Your signature, from the picture"} />
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
