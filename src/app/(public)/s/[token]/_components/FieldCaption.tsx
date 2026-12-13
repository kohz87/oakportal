"use client";

import type { CSSProperties } from "react";
import { isFieldNeeded } from "../_lib/is-field-needed";
import type { SignField } from "../_lib/signing-model";

// The current field's name in words beside its box, with whether it must be filled, and what is wrong with it. It sits under
// the box, or above it, or beside it: wherever it does not cover another of the signer's boxes.
export function FieldCaption({ field, others = [], problem }: { field: SignField; others?: SignField[]; problem?: string }) {
  const right = field.x + field.width;
  const bottom = field.y + field.height;
  // Room for about a line or two of words, as a share of the page's height.
  const taken = (from: number, to: number) =>
    others.some((other) => other.id !== field.id && other.x < field.x + 0.4 && other.x + other.width > field.x && other.y < to && other.y + other.height > from);
  const below = bottom <= 0.92 && !taken(bottom, bottom + 0.045);
  const above = !below && field.y >= 0.06 && !taken(field.y - 0.045, field.y);
  // Anchored to the box's right edge on the right half, so it never runs off the page.
  const end = field.x > 0.5;
  const across: CSSProperties = end
    ? { right: (1 - right) * 100 + "%", maxWidth: right * 100 + "%" }
    : { left: field.x * 100 + "%", maxWidth: (1 - field.x) * 100 + "%" };
  const beside: CSSProperties = end
    ? { right: (1 - field.x) * 100 + "%", maxWidth: field.x * 100 + "%", top: field.y * 100 + "%" }
    : { left: right * 100 + "%", maxWidth: (1 - right) * 100 + "%", top: field.y * 100 + "%" };
  const style: CSSProperties = below ? { ...across, top: bottom * 100 + "%" } : above ? { ...across, bottom: (1 - field.y) * 100 + "%" } : beside;
  const need = field.type === "DATE_SIGNED" ? "filled in for you" : isFieldNeeded(field) ? "required" : "optional";
  return (
    // The box's button already says the name, and the problem list says the problem, so this is for the eye only.
    <span className="sgn-caption" style={style} aria-hidden="true">
      <span>{field.name}</span>
      {" · " + need}
      {problem ? <span className="sgn-caption-problem">{problem}</span> : null}
    </span>
  );
}
