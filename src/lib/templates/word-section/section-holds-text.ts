// Why a Word file cannot become a section: it holds something a section has no place for.
export function sectionHoldsText(what: string): string {
  return "Its Word file holds " + what + ", which Oakportal can't bring over into a section.";
}
