"use client";

import { useEffect, useRef } from "react";
import type { OtherMark, PageSize, SignField, SigningAnswers } from "../_lib/signing-model";
import { isFieldDone } from "../_lib/is-field-done";
import { FieldButton } from "./FieldButton";
import { FieldCaption } from "./FieldCaption";
import { OtherSignature } from "./OtherSignature";
import { PageCanvas } from "./PageCanvas";
import { useNearScreen } from "./use-near-screen";

// One page of a document: the picture (when the document is loaded and the page is near), then other people's pictures, then
// the signer's field buttons. The boxes are always here, so a jump has something to land on before any canvas is drawn.
export function SigningPageSheet({
  src,
  pageNumber,
  size,
  ready,
  fields,
  marks,
  answers,
  currentId,
  invalidIds,
  currentProblem,
  onActivate,
  onVisible,
}: {
  src: string;
  pageNumber: number;
  size: PageSize | null;
  ready: boolean;
  fields: SignField[];
  marks: OtherMark[];
  answers: SigningAnswers;
  currentId: string | null;
  invalidIds: string[];
  /** What is wrong with the current field, if anything. */
  currentProblem?: string;
  onActivate(field: SignField, box: PageSize | null): void;
  onVisible(page: number): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearScreen(ref, "100% 0px");
  const middle = useNearScreen(ref, "-45% 0px -45% 0px");

  // The page in the middle of the screen is the current one for the thumbnails.
  useEffect(() => {
    if (middle) onVisible(pageNumber);
    // onVisible is a fresh function each render; only the screen position matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [middle, pageNumber]);

  const aspectRatio = size ? size.width + " / " + size.height : "595 / 842";
  return (
    <div ref={ref} className="sgn-page" style={{ aspectRatio }} data-page={pageNumber}>
      {ready ? <PageCanvas src={src} pageNumber={pageNumber} near={near} /> : null}
      {marks.map((mark) => (
        <OtherSignature key={mark.key} mark={mark} />
      ))}
      {fields.map((field) => (
        <FieldButton
          key={field.id}
          field={field}
          answers={answers}
          current={field.id === currentId}
          invalid={invalidIds.includes(field.id)}
          size={size}
          onActivate={onActivate}
        />
      ))}
      {/* A filled field has no caption, which would cover the words beside it; a problem with it is still shown. */}
      {fields
        .filter((field) => field.id === currentId && (!isFieldDone(field, answers) || invalidIds.includes(field.id)))
        .map((field) => (
          <FieldCaption key={field.id} field={field} others={fields} problem={currentProblem} />
        ))}
    </div>
  );
}
