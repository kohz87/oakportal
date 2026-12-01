// The label for an ID number: "NRIC no.", "UEN"... from its recorded type; a company's without a type is a registration number.
export function idLabel(type: string | null, corporate: boolean): string {
  switch ((type ?? "").toUpperCase()) {
    case "NRIC": return "NRIC no.";
    case "FIN": return "FIN";
    case "PASSPORT": return "Passport no.";
    case "UEN": return "UEN";
    default: return corporate ? "Registration no." : "ID no.";
  }
}
