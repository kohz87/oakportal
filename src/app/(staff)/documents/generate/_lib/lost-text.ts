// Why a document whose wording was written in another text of its template cannot be made as it is.
export function lostText(document: string, company: string): string {
  return "What you wrote in " + document + " for " + company + " does not fit its text any more.";
}
