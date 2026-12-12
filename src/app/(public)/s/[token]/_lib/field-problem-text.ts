import type { FieldProblemWhy } from "@/server/esigning/public/plan-field-values";

// The plain-words message for one field's problem. Quotes the field's name and says where the field is.
export function fieldProblemText(why: FieldProblemWhy, entry: { name: string; where: string; documentName: string }): string {
  const place = entry.where.toLowerCase() + " of " + entry.documentName;
  const name = '"' + entry.name + '"';
  switch (why) {
    case "long":
      return name + " on " + place + " is too long. Use up to 500 characters.";
    case "fit":
      return name + " does not fit its box on " + place + ". Shorten it, or ask the sender for a bigger box.";
    case "required":
      return "Fill in " + name + " on " + place + ".";
    case "tick":
      return "Tick " + name + " on " + place + " to sign.";
    case "signature":
      return "Draw, type or upload your signature.";
    case "initials":
      return "Draw, type or upload your initials. They are given separately from your signature.";
  }
}
