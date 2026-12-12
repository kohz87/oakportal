// The words on a field's button on the document, by what the signer does there.
export function fieldActionLabel(type: string): string {
  switch (type) {
    case "SIGNATURE":
      return "Sign here";
    case "INITIALS":
      return "Initial here";
    case "CHECKBOX":
      return "Tick";
    case "DATE_SIGNED":
      return "Date signed";
    default:
      return "Fill in";
  }
}
