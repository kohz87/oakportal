"use client";

import { Fragment, useEffect, useRef } from "react";
import type { FieldGuide, OtherMark, PageSize, SignField, SigningAnswers } from "../_lib/signing-model";
import { isFieldDone } from "../_lib/is-field-done";
import { FieldButton } from "./FieldButton";
import { MeasuredFieldCaption } from "./MeasuredFieldCaption";
import { OtherSignature } from "./OtherSignature";
import { PageCanvas } from "./PageCanvas";
import { useNearScreen } from "./use-near-screen";
import { useShownSize } from "./use-shown-size";

// One page of a document: the picture (when the document is loaded and the page is near), then what other people have put on it, then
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
  guide,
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
  /** The count and the way on, shown beside the current field. Absent in the staff preview. */
  guide?: FieldGuide;
  onActivate(field: SignField, box: PageSize | null): void;
  onVisible(page: number): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useShownSize(ref);
  const near = useNearScreen(ref, "100% 0px");
  const middle = useNearScreen(ref, "-45% 0px -45% 0px");

  // The page in the middle of the screen is the current one for the thumbnails.
  useEffect(() => {
    if (middle) onVisible(pageNumber);
    // onVisible is a fresh function each render; only the screen position matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [middle, pageNumber]);

  const aspectRatio = size ? size.width + " / " + size.height : "595 / 842";
  // The sheet with the current field sits above the next one, so a guide at its foot is not painted over.
  const holdsCurrent = fields.some((field) => field.id === currentId);
  return (
    <div ref={ref} className="sgn-page" style={{ aspectRatio }} data-page={pageNumber} data-current={holdsCurrent ? "true" : undefined}>
      {ready ? <PageCanvas src={src} pageNumber={pageNumber} near={near} /> : null}
      {marks.map((mark) => (
        <OtherSignature key={mark.key} mark={mark} size={size} />
      ))}
      {fields.map((field) => (
        <Fragment key={field.id}>
          <FieldButton
            field={field}
            answers={answers}
            current={field.id === currentId}
            invalid={invalidIds.includes(field.id)}
            size={size}
            onActivate={onActivate}
          />
          {/* Right after its box, so Tab goes from the box to the guide. Without a guide a filled field has no caption. */}
          {field.id === currentId &&
          // With nothing to count, a done field has a caption only if it keeps its own line.
          ((guide && (guide.total > 0 || field.type === "CHECKBOX" || field.type === "DATE_SIGNED")) ||
            !isFieldDone(field, answers) ||
            invalidIds.includes(field.id)) ? (
            <MeasuredFieldCaption
              field={field}
              others={fields}
              shown={shown}
              problem={currentProblem}
              guide={guide}
              answers={answers}
            />
          ) : null}
        </Fragment>
      ))}
    </div>
  );
}
