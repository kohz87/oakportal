export interface AutoSignPlan {
  documents: string[];
  signatureIds: string[];
  initialsIds: string[];
  dateCount: number;
  requiredLeft: number;
  optionalLeft: number;
  boxCount: number;
  finishesNow: boolean;
}

const TEXT_TYPES = ["TEXT", "NAME", "COMPANY", "TITLE", "CHECKBOX"];

// What one press will fill for this signer, and what is left for them to fill by hand. Pure: no reads, no writes.
// Answers already in their saved progress are not left. With no saved initials, an initials box is left unless they have
// already put their own initials in it; then the press signs it with those.
export function planAutoSign(
  documents: readonly { fileName: string; fields: readonly { id: string; type: string; required: boolean }[] }[],
  hasInitials: boolean,
  draft: { fields: Record<string, string>; initials: string } = { fields: {}, initials: "" },
): AutoSignPlan {
  const plan: AutoSignPlan = {
    documents: documents.map((doc) => doc.fileName),
    signatureIds: [],
    initialsIds: [],
    dateCount: 0,
    requiredLeft: 0,
    optionalLeft: 0,
    boxCount: 0,
    finishesNow: false,
  };
  for (const doc of documents) {
    for (const field of doc.fields) {
      if (field.type === "SIGNATURE") plan.signatureIds.push(field.id);
      else if (field.type === "INITIALS") {
        if (hasInitials || (draft.initials !== "" && draft.fields[field.id] === "on")) plan.initialsIds.push(field.id);
        else plan.requiredLeft += 1;
      } else if (field.type === "DATE_SIGNED") plan.dateCount += 1;
      else if (TEXT_TYPES.includes(field.type)) {
        const answer = draft.fields[field.id] ?? "";
        if (field.type === "CHECKBOX" ? answer === "on" : answer.trim() !== "") continue;
        if (field.required) plan.requiredLeft += 1;
        else plan.optionalLeft += 1;
      }
    }
  }
  plan.boxCount = plan.signatureIds.length + plan.initialsIds.length;
  plan.finishesNow = plan.requiredLeft === 0;
  return plan;
}
