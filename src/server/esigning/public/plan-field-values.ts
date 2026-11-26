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

export type FieldPlan = { ok: true; writes: PlannedWrite[] } | { ok: false; fieldErrors: Record<string, string[]> };

const MAX_TEXT = 500;
const SIGNATURE_TYPES = new Set(["SIGNATURE", "INITIALS"]);

// Turns the signer's inputs into one write per field. Signature and initials use the drawn image (usesSignature);
// date-signed is set to today's date in Singapore format; text fields come from the form, and required ones must be filled.
export function planFieldValues(
  fields: PlanField[],
  inputs: Record<string, string>,
  todayLabel: string,
  hasSignatureImage: boolean,
): FieldPlan {
  const writes: PlannedWrite[] = [];
  const fieldErrors: Record<string, string[]> = {};
  for (const field of fields) {
    if (SIGNATURE_TYPES.has(field.type)) {
      if (!hasSignatureImage) fieldErrors[field.id] = ["Draw or type your signature."];
      writes.push({ fieldId: field.id, value: null, usesSignature: true });
      continue;
    }
    if (field.type === "DATE_SIGNED") {
      writes.push({ fieldId: field.id, value: todayLabel, usesSignature: false });
      continue;
    }
    const raw = (inputs[field.id] ?? "").trim();
    if (field.type === "CHECKBOX") {
      writes.push({ fieldId: field.id, value: raw === "on" ? "on" : "", usesSignature: false });
      continue;
    }
    if (raw.length > MAX_TEXT) {
      fieldErrors[field.id] = ["Keep this under " + MAX_TEXT + " characters."];
      continue;
    }
    if (field.required && raw === "") {
      fieldErrors[field.id] = [(field.label ?? "This field") + " is required."];
      continue;
    }
    writes.push({ fieldId: field.id, value: raw, usesSignature: false });
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, writes };
}
