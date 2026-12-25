export interface PlanField {
  id: string;
  type: string;
  required: boolean;
  label: string | null;
}

export interface PlannedWrite {
  fieldId: string;
  value: string | null;
  /** Which of the signer's two images goes in this box; null for a text, date or checkbox field. */
  image: "signature" | "initials" | null;
}

export type FieldProblemWhy = "required" | "long" | "tick" | "signature" | "initials" | "fit" | "print";

export interface FieldProblem {
  fieldId: string;
  why: FieldProblemWhy;
  /** For "print": where the characters that can't be printed stand in the trimmed answer (NFC), counted in characters. Never the characters. */
  at?: number[];
}

export type FieldPlan =
  | { ok: true; writes: PlannedWrite[] }
  | { ok: false; fieldErrors: Record<string, string[]>; problems: FieldProblem[] };

const MAX_TEXT = 500;

// Turns the signer's inputs into one write per field. Signature fields use the signature image and Initials fields the
// separate initials image (one never stands in for the other), and each such box must have been applied on its own ("on"); date-signed is set to today's date in Singapore format; text fields come from the form, and required ones must be filled.
// A required checkbox must be ticked. A failed plan lists each wrong field with the reason.
export function planFieldValues(
  fields: PlanField[],
  inputs: Record<string, string>,
  todayLabel: string,
  images: { signature: boolean; initials: boolean },
): FieldPlan {
  const writes: PlannedWrite[] = [];
  const fieldErrors: Record<string, string[]> = {};
  const problems: FieldProblem[] = [];
  const refuse = (fieldId: string, why: FieldProblemWhy, message: string) => {
    fieldErrors[fieldId] = [message];
    problems.push({ fieldId, why });
  };
  for (const field of fields) {
    // A picture alone fills nothing: the signer applies it to each box, and the post says so with "on".
    if (field.type === "SIGNATURE") {
      if (!images.signature) refuse(field.id, "signature", "Draw or type your signature.");
      else if (inputs[field.id] !== "on") refuse(field.id, "signature", "Sign every signature box.");
      writes.push({ fieldId: field.id, value: null, image: "signature" });
      continue;
    }
    if (field.type === "INITIALS") {
      if (!images.initials) refuse(field.id, "initials", "Draw or type your initials.");
      else if (inputs[field.id] !== "on") refuse(field.id, "initials", "Fill every initials box.");
      writes.push({ fieldId: field.id, value: null, image: "initials" });
      continue;
    }
    if (field.type === "DATE_SIGNED") {
      writes.push({ fieldId: field.id, value: todayLabel, image: null });
      continue;
    }
    const raw = (inputs[field.id] ?? "").trim();
    if (field.type === "CHECKBOX") {
      if (field.required && raw !== "on") refuse(field.id, "tick", "Tick " + (field.label ?? "this box") + " to sign.");
      else writes.push({ fieldId: field.id, value: raw === "on" ? "on" : "", image: null });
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
    writes.push({ fieldId: field.id, value: raw, image: null });
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors, problems };
  return { ok: true, writes };
}
