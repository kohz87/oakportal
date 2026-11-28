// Audit summaries are written by the services as program text ("2 field(s)", "to SHARE_LINK"). This turns one into plain
// English for display: the right singular or plural, no empty "(0 ... finding(s))" bracket, and the delivery code as words. Other codes (SG_ECI) stay as written.
export function plainAuditSummary(summary: string): string {
  let text = summary.replace(/\s*\(0 [^()]*\([a-z]+\)\)/g, "");
  text = text.replace(/(\d+) ([A-Za-z ]*?)([A-Za-z]+)\((s|es)\)/g, (_all, count: string, lead: string, word: string, ending: string) => {
    const n = Number(count);
    const noun = n === 1 ? word : word + ending;
    return (n === 0 ? "no" : count) + " " + lead + noun;
  });
  text = text.replace(/\bSHARE_LINK\b/g, "share link");
  return text.replace(/ to EMAIL\b/g, " to email");
}
