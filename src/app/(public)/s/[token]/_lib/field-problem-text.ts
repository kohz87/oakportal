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
    case "print":
      return name + " on " + place + " has characters that can't be printed. Use other letters.";
    case "required":
      return "Fill in " + name + " on " + place + ".";
    case "tick":
      return "Tick " + name + " on " + place + " to sign.";
    case "signature":
      return "Sign " + name + " on " + place + ".";
    case "initials":
      return "Add your initials to " + name + " on " + place + ".";
  }
}
