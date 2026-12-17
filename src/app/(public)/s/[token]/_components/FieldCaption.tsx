"use client";

import type { CSSProperties, Ref } from "react";
import { Button } from "@/components/ui";
import { isFieldDone } from "../_lib/is-field-done";
import { isFieldNeeded } from "../_lib/is-field-needed";
import { pictureKind } from "../_lib/picture-kind";
import type { FieldGuide, PageSize, SignField, SigningAnswers } from "../_lib/signing-model";

// The guide at the current field: its name, whether it must be filled, what is wrong with it, how far the signer has got and
// the way to the next field. It sits under the box, or above it, or beside it: wherever it does not cover another of the
// signer's boxes.
export function FieldCaption({
  field,
  others = [],
  problem,
  guide,
  answers,
  onChange,
  shown,
  own,
  spanRef,
}: {
  field: SignField;
  others?: SignField[];
  problem?: string;
  guide?: FieldGuide;
  /** With onChange, shows "Change" on a signature or initials box that is filled. */
  answers?: SigningAnswers;
  onChange?: () => void;
  /** The page's size on screen in pixels, once measured. */
  shown?: PageSize;
  /** The guide's own size in pixels, once it has been drawn and measured. */
  own?: PageSize;
  spanRef?: Ref<HTMLSpanElement>;
}) {
  const right = field.x + field.width;
  const bottom = field.y + field.height;
  // Room the guide needs, as shares of the page: its measured size (with its 3px margins), or until then an estimate. A line
  // of words and a touch-sized button take much more of a phone's page than of a desktop's.
  const tall = shown ? (own ? own.height + 6 : 72 + (problem ? 18 : 0)) / shown.height : 0.08;
  const wide = shown ? Math.min(1, own ? own.width / shown.width : Math.max(0.4, 220 / shown.width)) : 0.4;
  // Anchored to the box's right edge on the right half, so it never runs off the page.
  const end = field.x > 0.5;
  // The signer's other boxes that a guide with this left edge, width and top would cover.
  const covered = (left: number, width: number, top: number) =>
    others.filter((other) => other.id !== field.id && other.x < left + width && other.x + other.width > left && other.y < top + tall && other.y + other.height > top);
  const lane = (top: number) => covered(end ? right - wide : field.x, wide, top);
  const below = bottom + tall <= 0.94 && lane(bottom).length === 0;
  const above = !below && field.y - tall >= 0.02 && lane(field.y - tall).length === 0;
  const across: CSSProperties = end
    ? { right: (1 - right) * 100 + "%", maxWidth: right * 100 + "%" }
    : { left: field.x * 100 + "%", maxWidth: (1 - field.x) * 100 + "%" };
  // Beside the box only where the guide fits (its buttons need at least 180px) and no other box is in the way.
  const room = end ? field.x : 1 - right;
  const level = Math.max(0, Math.min(field.y, 1 - tall));
  const span = own ? Math.min(room, wide) : room;
  const fits = shown ? room * shown.width + 1 >= Math.max(180, own?.width ?? 0) : room >= 0.35;
  const beside = fits && covered(end ? field.x - span : right, span, level).length === 0;
  // With no place next to the box: the first clear gap below the boxes in the way, else above them, so no box loses its taps.
  function clearPlace(): CSSProperties {
    for (let top = bottom; top + tall <= 1; ) {
      const hit = lane(top);
      if (hit.length === 0) return { ...across, top: top * 100 + "%" };
      top = Math.max(...hit.map((other) => other.y + other.height));
    }
    for (let edge = field.y; edge - tall >= 0; ) {
      const hit = lane(edge - tall);
      if (hit.length === 0) return { ...across, bottom: (1 - edge) * 100 + "%" };
      edge = Math.min(...hit.map((other) => other.y));
    }
    return { ...across, top: bottom * 100 + "%" };
  }
  const style: CSSProperties = below
    ? { ...across, top: bottom * 100 + "%" }
    : above
      ? { ...across, bottom: (1 - field.y) * 100 + "%" }
      : beside
        ? end
          ? { right: (1 - field.x) * 100 + "%", maxWidth: field.x * 100 + "%", top: level * 100 + "%" }
          : { left: right * 100 + "%", maxWidth: (1 - right) * 100 + "%", top: level * 100 + "%" }
        : clearPlace();
  const need = field.type === "DATE_SIGNED" ? "filled in for you" : isFieldNeeded(field) ? "required" : "optional";
  const changeable = onChange && answers && pictureKind(field.type) !== null && isFieldDone(field, answers);
  const finished = guide !== undefined && guide.done >= guide.total;
  // On the only field left, "Next field" would lead nowhere, so the count is said without a button.
  const last = guide !== undefined && answers !== undefined && guide.total - guide.done === 1 && isFieldNeeded(field) && !isFieldDone(field, answers);
  return (
    <span ref={spanRef} className="sgn-caption" style={style}>
      {/* The box's button already says the name, and the problem list says the problem, so these are for the eye only. */}
      <span aria-hidden="true">
        <span>{field.name}</span>
        {" · " + need}
      </span>
      {problem ? (
        <span className="sgn-caption-problem" aria-hidden="true">
          {problem}
        </span>
      ) : null}
      {guide || changeable ? (
        <span className="sgn-caption-acts">
          {guide && last ? <span>{`${guide.done} of ${guide.total} ${guide.noun} · This is the last one`}</span> : null}
          {guide && guide.total > 0 && !last ? (
            <Button size="sm" onClick={finished ? guide.onFinish : guide.onNext}>
              {finished
                ? `${guide.total > 1 ? "All " + guide.total : "1 of 1"} ${guide.noun} · Go to Finish signing`
                : `${guide.done} of ${guide.total} ${guide.noun} · Next field`}
            </Button>
          ) : null}
          {changeable ? (
            <Button size="sm" aria-label={"Change " + field.name} onClick={onChange}>
              Change
            </Button>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
