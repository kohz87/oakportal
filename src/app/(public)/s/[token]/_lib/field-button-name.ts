import { fieldActionLabel } from "./field-action-label";
import { isFieldDone } from "./is-field-done";
import { isFieldNeeded } from "./is-field-needed";
import { pictureKind } from "./picture-kind";
import type { SignField, SigningAnswers } from "./signing-model";

// The accessible name of a field's button, read out in full: action, name, state, then where it is.
export function fieldButtonName(field: SignField, answers: SigningAnswers): string {
  const where = "page " + field.page + " of " + field.documentName;
  if (field.type === "DATE_SIGNED") {
    return "Date signed: " + field.value + ", filled in for you, " + where;
  }
  // A signed box is changed by pressing it, so its name says so.
  const filled = pictureKind(field.type) ? "filled, can be changed" : "filled";
  const state = isFieldDone(field, answers) ? filled : isFieldNeeded(field) ? "required" : "optional";
  return fieldActionLabel(field.type) + ": " + field.name + ", " + state + ", " + where;
}
