import { isRecord } from "@/lib/db/is-record";
import { openPoints, type OpenPoints } from "@/lib/live-doc/open-points";
import { printsServices } from "@/lib/templates/agreement/prints-services";
import { findDeadRefs } from "@/lib/templates/numbering/find-dead-refs";
import { isWordDocument } from "./is-word-document";
import { readStoredLive } from "./live/read-stored-live";

// What is open in a stored document (open-points.ts). Its printed page can tell more than its values: an ID number that could not be read when it was printed. One without live fields (a Word file, an older text)
// has what was noted when it was made or saved. noted: the validationDiagnostics of its batch item. A gap in a scope of work is
// no blank: nobody can fill it in here, and what stops the letter names it (letter-scope-problem.ts).
export function openPointsOf(doc: { id: string; content: string; contentJson: unknown; liveState: unknown; metadata: unknown }, noted: unknown): OpenPoints {
  const live = readStoredLive(doc);
  const dead = isWordDocument(doc) ? 0 : findDeadRefs(doc.content).length;
  if (!live) return { blanks: isRecord(noted) && Array.isArray(noted.missing) ? noted.missing.length : 0, deadRefs: dead, needs: [] };
  const open = openPoints(live);
  const gaps = (html: string) => (html.match(/<span class="tpl-missing">/g) ?? []).length;
  const inScopes = printsServices(live.doc) ? (live.state.agreement?.services ?? []).reduce((sum, { html }) => sum + gaps(html), 0) : 0;
  const marked = gaps(doc.content) - dead - inScopes;
  return { ...open, blanks: Math.max(open.blanks, marked), deadRefs: Math.max(open.deadRefs, dead) };
}
