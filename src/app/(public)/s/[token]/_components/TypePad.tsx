"use client";

import { useEffect, useRef, useState } from "react";
import { TextInput } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { checkSignaturePng } from "../_lib/check-signature-png";
import { createRenderTickets } from "../_lib/render-ticket";
import type { SignatureKind } from "../_lib/signing-model";
import { typedSignatureImage } from "../_lib/typed-signature-image";

// Type a name (or initials) and see it in the script font. The picture is made from the same font the page already has; when
// that font has not loaded, nothing is accepted rather than a fallback typeface.
export function TypePad({ kind, initial, onPicture }: { kind: SignatureKind; initial: string; onPicture(dataUrl: string): void }) {
  const [value, setValue] = useState(initial);
  const [preview, setPreview] = useState("");
  const [note, setNote] = useState("");
  const [tickets] = useState(createRenderTickets);
  const probe = useRef<HTMLSpanElement>(null);
  const initials = kind === "initials";

  // Draws the text; a newer keystroke makes an older render give way.
  async function render(text: string) {
    const ticket = tickets.take();
    if (!text.trim()) {
      setPreview("");
      setNote("");
      onPicture("");
      return;
    }
    const family = probe.current ? getComputedStyle(probe.current).fontFamily : "cursive";
    const url = await typedSignatureImage(text, family);
    if (!tickets.isCurrent(ticket)) return;
    if (!url) {
      setPreview("");
      setNote(initials ? "The signature font did not load; reload the page, or draw your initials instead." : "The signature font did not load; reload the page, or draw your signature instead.");
      onPicture("");
      return;
    }
    setNote("");
    const accepted = checkSignaturePng(url) ? "" : url;
    setPreview(accepted);
    onPicture(accepted);
  }

  useEffect(() => {
    if (initial.trim()) void render(initial);
    // Leaving the pad drops any picture still on its way, so it cannot replace one made another way.
    return () => tickets.cancel();
    // Only the first value is drawn here; later changes come from typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="sgn-typepad">
      <TextInput
        aria-label={initials ? "Type your initials" : "Type your full name"}
        maxLength={initials ? 8 : 80}
        autoComplete={initials ? "off" : "name"}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          // Outside a form, so the dialog is told, and asks before closing throws the typing away.
          markDialogDirty(event.target);
          void render(event.target.value);
        }}
      />
      <span ref={probe} className="sig" hidden aria-hidden="true" />
      <div className="sgn-typepad-preview">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser
          <img className="sgn-pic" src={preview} alt={initials ? "Your initials as typed" : "Your signature as typed"} />
        ) : (
          <span className="foot-note">{initials ? "Your initials will look like this" : "Your signature will look like this"}</span>
        )}
      </div>
      {note ? (
        <p className="form-error" role="alert">
          {note}
        </p>
      ) : null}
    </div>
  );
}
