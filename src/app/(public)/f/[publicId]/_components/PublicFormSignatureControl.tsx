"use client";

import { useEffect, useRef, useState } from "react";
import { Button, TextInput } from "@/components/ui";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFieldAria } from "./public-field-aria";
import { PublicSignatureDialog } from "./PublicSignatureDialog";

export const SIGNATURE_APPLY_EVENT = "pub-signature-apply";

export interface PublicFormSignatureControlProps {
  field: { key: string; isRequired: boolean; isReadOnly: boolean };
  value: string;
  id: string;
  aria: PublicFieldAria;
}

// A signature question. With no script it is the typed-name box, so nobody is left unable to sign. With script it is one box to click:
// the dialog takes a drawn, typed or uploaded signature, and it comes back as a picture, posted as its own input. A name a saved draft
// holds from before is shown in the box and posted as it was, until a signature replaces it or Clear removes it.
export function PublicFormSignatureControl({ field, value, id, aria }: PublicFormSignatureControlProps) {
  const storedPicture = readSignatureImage(value) ? value : null;
  const [ready, setReady] = useState(false);
  const [picture, setPicture] = useState<string | null>(storedPicture);
  const [typed, setTyped] = useState(storedPicture ? "" : value);
  const started = useRef(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  // The other signature questions on the page, found when the dialog opens, for "use this signature for all".
  const [otherKeys, setOtherKeys] = useState<string[]>([]);
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    const onApply = (event: Event) => {
      const detail = (event as CustomEvent<{ dataUrl: string; keys: string[] }>).detail;
      if (detail.keys.includes(field.key)) setPicture(detail.dataUrl);
    };
    window.addEventListener(SIGNATURE_APPLY_EVENT, onApply);
    return () => window.removeEventListener(SIGNATURE_APPLY_EVENT, onApply);
  }, [field.key]);

  // What the person did (a signature added, edited or cleared, also for all signatures at once) is announced like a typed change, so the
  // page can take a mark off the question. Not on the first draw.
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      return;
    }
    const box = document.getElementById(id);
    box?.dispatchEvent(new Event("input", { bubbles: true }));
    box?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [picture, typed, id]);

  if (field.isReadOnly) {
    // A drawn picture is a data address, which the image component cannot optimise.
    // eslint-disable-next-line @next/next/no-img-element
    return picture ? <img className="pub-sig-preview" src={picture} alt="Signature preview" /> : <p className="mut">{typed}</p>;
  }
  if (!ready) {
    return (
      <>
        <TextInput id={id} name={answerInputName(field.key)} value={typed} onChange={(event) => setTyped(event.target.value)} required={field.isRequired && !storedPicture} maxLength={200} {...aria} />
        {storedPicture ? <input type="hidden" name={"signature-image:" + field.key} value={storedPicture} /> : null}
      </>
    );
  }
  const openDialog = () => {
    const keys = Array.from(document.querySelectorAll("[data-signature-key]"))
      .map((node) => node.getAttribute("data-signature-key") ?? "")
      .filter((key) => key !== "" && key !== field.key);
    setOtherKeys(keys);
    setDialogOpen(true);
  };
  const adopt = (dataUrl: string, applyToAll: boolean) => {
    setPicture(dataUrl);
    setDialogOpen(false);
    if (applyToAll) window.dispatchEvent(new CustomEvent(SIGNATURE_APPLY_EVENT, { detail: { dataUrl, keys: otherKeys } }));
  };
  return (
    <div className="pub-sig" data-signature-key={field.key}>
      <button type="button" className="pub-sig-box" onClick={openDialog} {...aria} id={id} aria-label={aria["aria-label"] ?? (picture ? "Edit your signature" : "Add your signature")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture ? <img className="pub-sig-preview" src={picture} alt="Signature preview" /> : typed ? <span className="pub-sig-typed">{typed}</span> : <span className="pub-sig-hint">Click here to draw, type or upload your signature</span>}
      </button>
      <div className="acts">
        <Button onClick={openDialog}>{picture || typed ? "Edit" : "Add signature"}</Button>
        {picture || typed ? (
          <Button
            onClick={() => {
              setPicture(null);
              setTyped("");
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>
      {picture ? <input type="hidden" name={"signature-image:" + field.key} value={picture} /> : typed ? <input type="hidden" name={answerInputName(field.key)} value={typed} /> : null}
      <PublicSignatureDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onAdopt={adopt}
        showApplyToAll={otherKeys.length > 0}
        label="Create your signature"
      />
    </div>
  );
}
