import * as enums from "@/generated/prisma/enums";
import { codeInSentence } from "./code-in-sentence";
import { CODE_LABELS, EXTRA_WORD_CODES } from "./code-label-map";

const CODE = "[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*";
const KEEP_CAPITALS = new Set(["ACRA", "UEN", "NRIC", "FIN", "GST", "PDF", "CSV", "SMS", "MCP", "API", "AGM", "ECI", "IRAS", "CPF"]);
// Codes the services used to write into old summaries: enum values (PROSPECT, SECRETARY, REGISTERED_OFFICE) and stored share
// classes (ORDINARY). Only these are ever rewritten, and only in the fixed places below.
const KNOWN = new Set(
  [...EXTRA_WORD_CODES, ...Object.keys(CODE_LABELS), ...Object.values(enums).flatMap((group) => (typeof group === "object" && group ? Object.values(group as Record<string, string>) : []))].filter(
    (value) => !KEEP_CAPITALS.has(value),
  ),
);

// The places an old summary holds a code, each anchored to the wording a service wrote: prefix, code, then the rest.
const PLACES: readonly RegExp[] = [
  new RegExp("^(Set )(" + CODE + ")( address)$"),
  new RegExp("^(Saved share capital \\()(" + CODE + ")(\\))$"),
  new RegExp("^(Linked .+ as )(" + CODE + ")()$"),
  new RegExp("^(Ended .+ as )(" + CODE + ")((?: at .+)?)$"),
];
const STAGE = new RegExp("^(Stage of .+ changed from )(" + CODE + ")( to )(" + CODE + ")$");

// The fixed-plural phrases services wrote before the shared plural helper, each with its singular form for a count of one.
const FIXED_PLURALS: readonly (readonly [RegExp, string])[] = [
  [/^(Started a batch of 1) documents$/, "$1 document"],
  [/^(Split .+ into 1) documents$/, "$1 document"],
  [/^(Exported 1) history entries( as CSV)$/, "$1 history entry$2"],
  [/^(Exported 1) audit entries( as CSV)$/, "$1 audit entry$2"],
  [/^(Ended .+; cancelled 1) open deadlines$/, "$1 open deadline"],
  [/^(Activated the service agreement \(1) services,/, "$1 service,"],
  [/^(Generated the engagement letter \(1) placeholders missing\)$/, "$1 placeholder missing)"],
];

// What entries written before 26 Dec 2026 say of a section, each in the full wording a service wrote, so a record whose name holds the word is never touched.
const OLDER_WORDS: readonly (readonly [RegExp, string])[] = [
  [/^(Created|Saved|Archived|Restored|Saved a draft of|Discarded the draft of|Restored version \d+ of) partial (?=.)/, "$1 section "],
  [/^(Removed) partial (.+ from the recycle bin for good)$/, "$1 section $2"],
  [/^(Proposed moving) partial (.+ to the recycle bin\.)$/, "$1 section $2"],
  [/^Made (sections of template .+) standard clauses$/, "Saved $1 to the library"],
];

// Audit summaries are written by the services as program text ("2 field(s)", "to SHARE_LINK"). This turns one into plain
// English for display: the right singular or plural, no empty "(0 ... finding(s))" bracket, delivery words, and the codes older
// entries hold in the fixed places above. New entries are written as words by the services. Every other word is left exactly as
// stored, so names, file names and addresses in capitals are never touched.
export function plainAuditSummary(summary: string): string {
  let text = summary.replace(/\s*\(0 [^()]*\([a-z]+\)\)/g, "");
  // Entries written before the services used a plural helper: each phrase is matched in the full wording a service wrote, so a file or
  // company name that happens to contain "1 documents" is never touched.
  for (const [phrase, singular] of FIXED_PLURALS) text = text.replace(phrase, singular);
  for (const [phrase, said] of OLDER_WORDS) text = text.replace(phrase, said);
  // Older entries said the link was copied; all that was recorded is that it was shown to staff.
  text = text.replace(/^Copied the signing link for (.+)$/, "Showed the signing link for $1 to staff");
  text = text.replace(/(\d+) ([A-Za-z ]*?)([A-Za-z]+)\((s|es)\)/g, (_all, count: string, lead: string, word: string, ending: string) => {
    const n = Number(count);
    const noun = n === 1 ? word : word + ending;
    return (n === 0 ? "no" : count) + " " + lead + noun;
  });
  const words = (token: string) => (KNOWN.has(token) ? codeInSentence(token) : token);
  text = text.replace(STAGE, (_all, a: string, b: string, c: string, d: string) => a + words(b) + c + words(d));
  for (const place of PLACES) text = text.replace(place, (_all, a: string, b: string, c: string) => a + words(b) + c);
  return text.replace(/\bSHARE_LINK\b/g, "manual link").replace(/ to EMAIL\b/g, " to email");
}
