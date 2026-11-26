// A file name without its extension, for display: "Loan agreement.pdf" reads "Loan agreement".
export function stripExtension(name: string): string {
  return name.replace(/\.(pdf|docx?|xlsx?|png|jpe?g)$/i, "");
}
