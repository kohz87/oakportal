export interface PlanField {
  id: string;
  type: string;
  required: boolean;
  label: string | null;
}

export interface PlannedWrite {
  fieldId: string;
  value: string | null;
  usesSignature: boolean;
}

export type FieldProblemWhy = "required" | "long" | "tick" | "signature" | "fit";

export interface FieldProblem {
  fieldId: string;
  why: FieldProblemWhy;
}

export type FieldPlan =
  | { ok: true; writes: PlannedWrite[] }
  | { ok: false; fieldErrors: Record<string, string[]>; problems: FieldProblem[] };

const MAX_TEXT = 500;
const SIGNATURE_TYPES = new Set(["SIGNATURE", "INITIALS"]);

// Turns the signer's inputs into one write per field. Signature and initials use the drawn image (usesSignature);
// date-signed is set to today's date in Singapore format; text fields come from the form, and required ones must be filled.
// A required checkbox must be ticked. A failed plan lists each wrong field with the reason.
export function planFieldValues(
  fields: PlanField[],
  inputs: Record<string, string>,
  todayLabel: string,
  hasSignatureImage: boolean,
): FieldPlan {
  const writes: PlannedWrite[] = [];
  const fieldErrors: Record<string, string[]> = {};
  const problems: FieldProblem[] = [];
  const refuse = (fieldId: string, why: FieldProblemWhy, message: string) => {
    fieldErrors[fieldId] = [message];
    problems.push({ fieldId, why });
  };
  for (const field of fields) {
    if (SIGNATURE_TYPES.has(field.type)) {
      if (!hasSignatureImage) refuse(field.id, "signature", "Draw or type your signature.");
      writes.push({ fieldId: field.id, value: null, usesSignature: true });
      continue;
    }
    if (field.type === "DATE_SIGNED") {
      writes.push({ fieldId: field.id, value: todayLabel, usesSignature: false });
      continue;
    }
    const raw = (inputs[field.id] ?? "").trim();
    if (field.type === "CHECKBOX") {
      if (field.required && raw !== "on") refuse(field.id, "tick", "Tick " + (field.label ?? "this box") + " to sign.");
      else writes.push({ fieldId: field.id, value: raw === "on" ? "on" : "", usesSignature: false });
      continue;
    }
    if (raw.length > MAX_TEXT) {
      refuse(field.id, "long", "Use up to " + MAX_TEXT + " characters.");
      continue;
    }
    if (field.required && raw === "") {
      refuse(field.id, "required", (field.label ?? "This field") + " is required.");
      continue;
    }
    writes.push({ fieldId: field.id, value: raw, usesSignature: false });
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors, problems };
  return { ok: true, writes };
}
