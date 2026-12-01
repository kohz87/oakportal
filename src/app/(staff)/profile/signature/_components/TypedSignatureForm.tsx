"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { FormError } from "../../../_shared/FormError";
import { removeSpecimenAction } from "../actions/remove-specimen-action";
import { saveSpecimenAction } from "../actions/save-specimen-action";
import { renderTypedSignature } from "../_lib/render-typed-signature";

export interface TypedSignatureFormProps {
  /** The name typed at first. */
  initialName: string;
  /** The saved signature as a PNG data URL, or null. */
  image: string | null;
}

// The mockup's signature card body: a live script preview, "Type your signature", Save and a red Remove.
export function TypedSignatureForm({ initialName, image }: TypedSignatureFormProps) {
  const [text, setText] = useState(initialName);
  const [edited, setEdited] = useState(false);
  const [drawError, setDrawError] = useState("");
  const previewRef = useRef<HTMLSpanElement>(null);
  const [state, action, pending] = useActionState(saveSpecimenAction, null);
  useSavedToast(state, "Signature saved");
  const showSaved = image !== null && !edited;

  async function save(formData: FormData) {
    const family = previewRef.current ? getComputedStyle(previewRef.current).fontFamily : "cursive";
    try {
      formData.set("dataUrl", await renderTypedSignature(text.trim(), family));
      setDrawError("");
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : "The signature could not be drawn.");
      return;
    }
    action(formData);
  }

  return (
    <form action={save} className="spec-form">
      <input type="hidden" name="kind" value="signature" />
      <div className="li spec-preview">
        {showSaved ? (
          // A data URL of the person's own PNG; next/image has nothing to optimise here.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="spec-img" src={image} alt="Your saved signature" width={300} height={90} />
        ) : null}
        <span ref={previewRef} className="sig spec-sig" hidden={showSaved}>
          {text}
        </span>
      </div>
      <label className="field">
        Type your signature
        <input
          className="input"
          value={text}
          maxLength={60}
          onChange={(event) => {
            setText(event.target.value);
            setEdited(true);
          }}
        />
      </label>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending || text.trim() === ""}>
          {pending ? "Saving..." : "Save signature"}
        </Button>
        <Button type="submit" variant="danger" formAction={removeSpecimenAction} disabled={image === null}>
          Remove
        </Button>
      </div>
      {drawError ? <p className="form-error full" role="alert">{drawError}</p> : null}
      <FormError state={state} />
    </form>
  );
}
