"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Button, CountedTextInput, Field } from "@/components/ui";
import type { ActionResult } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { saveSpecimenAction } from "../actions/save-specimen-action";
import { renderTypedSignature } from "../_lib/render-typed-signature";

export interface TypedSignatureFormProps {
  /** The name typed at first. */
  initialName: string;
  /** Tells the page whether the typed name was changed and not saved yet. */
  onDirtyChange?: (dirty: boolean) => void;
}

const NAME_LIMIT = 60;

// The typed way: a live script preview (marked as not saved until it is), "Type your signature", and Save.
export function TypedSignatureForm({ initialName, onDirtyChange }: TypedSignatureFormProps) {
  const [text, setText] = useState(initialName);
  const [edited, setEdited] = useState(false);
  const [problem, setProblem] = useState("");
  const previewRef = useRef<HTMLSpanElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (previous: ActionResult | null, formData: FormData) => {
    const result = await saveSpecimenAction(previous, formData);
    if (result.ok) setEdited(false);
    return result;
  }, null);
  useSavedToast(state, "Signature saved", formRef);
  useEffect(() => onDirtyChange?.(edited), [edited, onDirtyChange]);

  async function save(formData: FormData) {
    if (text.trim() === "") {
      setProblem("Type your signature first.");
      return;
    }
    const family = previewRef.current ? getComputedStyle(previewRef.current).fontFamily : "cursive";
    try {
      formData.set("dataUrl", await renderTypedSignature(text.trim(), family));
      setProblem("");
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "The signature could not be drawn.");
      return;
    }
    // The pictured signature is made after an await, so the send is started as a transition to keep the pending state right.
    startTransition(() => action(formData));
  }

  return (
    <form ref={formRef} action={save} className="spec-form">
      <input type="hidden" name="kind" value="signature" />
      <p className="foot-note">{"Preview" + (edited ? ": not saved yet" : "")}</p>
      <div className="li spec-preview">
        <span ref={previewRef} className="sig spec-sig">
          {text}
        </span>
      </div>
      <Field label="Type your signature">
        <CountedTextInput
          limit={NAME_LIMIT}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setEdited(true);
            setProblem("");
          }}
        />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving..." : "Save signature"}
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
