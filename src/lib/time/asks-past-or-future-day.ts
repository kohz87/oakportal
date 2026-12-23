const OWN_DAY = /\b(birth(day|date)?|born|d ?o ?b|incorporat(ed|ion)|passport|expir(y|es|ed|ation)|valid (until|till|to)|year end(ed)?|f ?y ?e)\b/;

// True when a date question, by its label or key ("Date of birth", "passport_expiry", "company.incorporationDate", "D.O.B."), asks for a day that
// is past or future by nature. For questions the firm writes itself, where no form can say so: their date box has no Today button.
export function asksPastOrFutureDay(...names: (string | null | undefined)[]): boolean {
  return names.some((name) => OWN_DAY.test((name ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[^A-Za-z0-9]+/g, " ").toLowerCase()));
}
