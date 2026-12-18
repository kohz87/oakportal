"use client";

import type { CSSProperties } from "react";
import { fieldActionLabel } from "../_lib/field-action-label";
import { fieldButtonName } from "../_lib/field-button-name";
import { isFieldDone } from "../_lib/is-field-done";
import { isFieldNeeded } from "../_lib/is-field-needed";
import { pictureKind } from "../_lib/picture-kind";
import type { PageSize, SignField, SigningAnswers } from "../_lib/signing-model";
import { FieldPreviewText } from "./FieldPreviewText";

// One field the signer fills, drawn as a real button on the page. Its state (to do, optional, filled) is in data-state. What
// shows inside: the picture, the typed value, a tick, or the words for what to do.
export function FieldButton({
  field,
  answers,
  current,
  invalid,
  size,
  onActivate,
}: {
  field: SignField;
  answers: SigningAnswers;
  current: boolean;
  invalid: boolean;
  size: PageSize | null;
  onActivate(field: SignField, box: PageSize | null): void;
}) {
  const done = isFieldDone(field, answers);
  const state = done ? "filled" : isFieldNeeded(field) ? "todo" : "optional";
  const style = {
    "--x": field.x * 100 + "%",
    "--y": field.y * 100 + "%",
    "--w": field.width * 100 + "%",
    "--h": field.height * 100 + "%",
  } as CSSProperties;
  const box = size ? { width: field.width * size.width, height: field.height * size.height } : null;
  const need = isFieldNeeded(field) ? "required" : "optional";
  // Optional is said in words too, not by colour alone.
  const optional = state === "optional" && field.type !== "CHECKBOX" ? " (optional)" : "";
  const words = <span className="sgn-box-label">{fieldActionLabel(field.type) + optional}</span>;
  const typed = answers.fields[field.id] ?? "";
  // A signed box is changed by pressing it.
  const hint = done && pictureKind(field.type) ? "click to change" : need;
  let content = words;
  if (field.type === "SIGNATURE" || field.type === "INITIALS") {
    const picture = field.type === "SIGNATURE" ? answers.signature : answers.initials;
    // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser, nothing to optimise
    content = done ? <img src={picture} alt="" /> : words;
  } else if (field.type === "CHECKBOX") {
    content = done ? <span aria-hidden="true">X</span> : words;
  } else if (field.type === "DATE_SIGNED") {
    content = box ? <FieldPreviewText value={field.value} width={box.width} height={box.height} /> : <span>{field.value}</span>;
  } else if (done) {
    content = box ? <FieldPreviewText value={typed} width={box.width} height={box.height} /> : <span>{typed}</span>;
  }
  return (
    <button
      type="button"
      id={"box-" + field.id}
      className="sgn-box"
      data-type={field.type}
      data-state={state}
      style={style}
      aria-current={current ? "step" : undefined}
      aria-label={fieldButtonName(field, answers)}
      title={field.type === "DATE_SIGNED" ? field.name : field.name + " (" + hint + ")"}
      data-invalid={invalid ? "true" : undefined}
      aria-describedby={invalid ? "error-" + field.id : undefined}
      aria-pressed={field.type === "CHECKBOX" ? done : undefined}
      aria-disabled={field.type === "DATE_SIGNED" ? true : undefined}
      onClick={() => onActivate(field, box)}
    >
      <span className="sgn-box-in">{content}</span>
    </button>
  );
}
