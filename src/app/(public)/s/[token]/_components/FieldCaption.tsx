"use client";

import type { Ref } from "react";
import { Button } from "@/components/ui";
import { isFieldDone } from "../_lib/is-field-done";
import { isFieldNeeded } from "../_lib/is-field-needed";
import { placeFieldBubble } from "../_lib/place-field-bubble";
import type { FieldGuide, PageSize, SignField, SigningAnswers } from "../_lib/signing-model";

// The guide at the current field: its name and whether it must be filled (until it is), what is wrong with it, and a bubble
// with how far the signer has got that leads to the next field. It never covers another of the signer's boxes.
export function FieldCaption({
  field,
  others = [],
  problem,
  guide,
  answers,
  shown,
  own,
  spanRef,
}: {
  field: SignField;
  others?: SignField[];
  problem?: string;
  guide?: FieldGuide;
  /** Without answers the field counts as not done. */
  answers?: SigningAnswers;
  /** The page's size on screen in pixels, once measured. */
  shown?: PageSize;
  /** The guide's own size in pixels, once it has been drawn and measured. */
  own?: PageSize;
  spanRef?: Ref<HTMLSpanElement>;
}) {
  const { side, style } = placeFieldBubble({ field, others, page: shown, size: own, problem: Boolean(problem) });
  const done = field.type !== "DATE_SIGNED" && answers !== undefined && isFieldDone(field, answers);
  const need = field.type === "DATE_SIGNED" ? "filled in for you" : isFieldNeeded(field) ? "required" : "optional";
  // A ticked box shows only "X", so what was agreed to stays on the page. A date is never "done" here: its line says why
  // nothing opens.
  const named = !done || field.type === "CHECKBOX";
  const finished = guide !== undefined && guide.done >= guide.total;
  const words = guide ? (
    <>
      <span>{`${guide.done} out of ${guide.total} ${guide.noun}`}</span>{" "}
      <span>{finished ? "All required fields are complete." : "Click to continue to next field"}</span>
    </>
  ) : null;
  return (
    <span ref={spanRef} className="sgn-caption" data-side={side} style={style}>
      {/* The box's button already says the name, and the problem list says the problem, so these are for the eye only. */}
      {named ? (
        <span className="sgn-caption-need" aria-hidden="true">
          <span>{field.name}</span>
          {done ? null : " · " + need}
        </span>
      ) : null}
      {problem ? (
        <span className="sgn-caption-problem" aria-hidden="true">
          {problem}
        </span>
      ) : null}
      {guide && guide.total > 0 ? (
        finished ? (
          <span className="sgn-caption-bubble">{words}</span>
        ) : (
          <Button className="sgn-caption-bubble" onClick={guide.onNext}>
            {words}
          </Button>
        )
      ) : null}
    </span>
  );
}
