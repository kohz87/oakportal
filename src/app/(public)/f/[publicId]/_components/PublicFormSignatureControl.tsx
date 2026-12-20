"use client";

import { useEffect, useState } from "react";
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

// A signature question. With no script it is the typed-name box. With script it also takes a drawn or uploaded picture. A picture
// is posted as its own input, and the typed box then stops posting, so a drawing is never thrown away by a typed name.
export function PublicFormSignatureControl({ field, value, id, aria }: PublicFormSignatureControlProps) {
  const storedPicture = readSignatureImage(value) ? value : null;
  const [ready, setReady] = useState(false);
  const [picture, setPicture] = useState<string | null>(storedPicture);
  const [typed, setTyped] = useState(storedPicture ? "" : value);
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
      <TextInput
        id={id}
        name={picture ? undefined : answerInputName(field.key)}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        required={field.isRequired && !picture}
        hidden={picture !== null}
        maxLength={200}
        placeholder="Type your name"
        {...aria}
      />
      <button type="button" className="pub-sig-box" onClick={openDialog} aria-label={picture ? "Edit your signature" : "Add your signature"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture ? <img className="pub-sig-preview" src={picture} alt="Signature preview" /> : <span className="pub-sig-hint">Draw, type, or upload your signature</span>}
      </button>
      <div className="acts">
        <Button onClick={openDialog}>{picture ? "Edit" : "Add signature"}</Button>
        {picture ? <Button onClick={() => setPicture(null)}>Clear</Button> : null}
      </div>
      {picture ? <input type="hidden" name={"signature-image:" + field.key} value={picture} /> : null}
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
