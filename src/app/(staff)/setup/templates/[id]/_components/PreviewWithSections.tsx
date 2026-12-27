"use client";

import { useContext, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { PdfReadyLink } from "@/components/ui/PdfReadyLink";
import { usePdfTab } from "@/components/ui/use-pdf-tab";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import type { SectionDecision, SectionTicks } from "@/lib/templates/sections/decide-sections";
import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { groupAttrs } from "@/lib/templates/sections/parts/group-attrs";
import { groupParts } from "@/lib/templates/sections/parts/group-parts";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { sectionTicksQuery } from "@/lib/templates/sections/section-ticks-query";
import { templateTextProblem } from "@/lib/templates/sections/template-text-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { decidePreviewSectionsAction } from "../actions/decide-preview-sections-action";
import { PreviewStop } from "./PreviewStop";
import { TemplateScreenContext, type TemplateScreen } from "./template-screen-context";

export interface PreviewWithSectionsProps {
  /** Where the text is sent to be printed. */
  href: string;
}

type Asking = { screen: TemplateScreen; sections: SectionAttrs[]; decisions: SectionDecision[] };
// Why nothing was printed. by: what is wrong can be seen in the text itself, and goes with it, or only the server knows, and it stays until the next press.
type Stopped = { by: "text" } | { by: "server"; reason: string };

// Preview PDF: prints the template as it is on the screen, also what is not published yet. With sections, tick the ones to print, so each combination can be checked. The ticks start as the rules and
// defaults decide for the sample company, and the preview prints exactly what is ticked. A tab opens only for a PDF:
// what keeps it from being made stands under the button, until it is put right.
export function PreviewWithSections({ href }: PreviewWithSectionsProps) {
  const read = useContext(TemplateScreenContext);
  const pdf = usePdfTab();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [deciding, setDeciding] = useState(false);
  const [stopped, setStopped] = useState<Stopped | null>(null);
  const busy = deciding || pdf.busy;
  const [changed, setChanged] = useState<SectionTicks>({});
  const textOf = ({ doc, pageSize }: TemplateScreen) => ({ contentJson: JSON.stringify(dropEmptyLooks(doc)), pageSize });
  const problemOf = ({ doc }: TemplateScreen) => templateTextProblem(JSON.parse(JSON.stringify(dropEmptyLooks(doc))) as TiptapNode);
  const stop = (reason: string) => setStopped({ by: "server", reason });
  const print = async (screen: TemplateScreen, ticks: SectionTicks) => {
    setStopped(null);
    const reason = await pdf.open(href, { ...textOf(screen), ticks: sectionTicksQuery(ticks) });
    if (reason) stop(reason);
  };
  const press = async () => {
    if (!read || busy) return;
    const screen = read();
    setStopped(null);
    pdf.clear();
    if (problemOf(screen)) return setStopped({ by: "text" });
    // The editor's attributes are objects without a prototype, which the server refuses: as text and back they are plain.
    const sections = JSON.parse(JSON.stringify(listSections(dropEmptyLooks(screen.doc)).map(({ attrs }) => attrs))) as SectionAttrs[];
    if (sections.length === 0) return print(screen, {});
    setDeciding(true);
    const answer = await decidePreviewSectionsAction(sections).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Check your connection and try again." }));
    setDeciding(false);
    if (!answer.ok) return stop(answer.error);
    setChanged({});
    setAsking({ screen, sections, decisions: answer.decisions });
  };
  const { sections = [], decisions = [] } = asking ?? {};
  const nameOf = (key: string) => asking?.screen.names.get(key) ?? ruleFieldLabel(key);
  // What stands under a numbered heading goes with it, so it has no tick of its own.
  const rows = groupParts(sections, (one) => one).map(groupAttrs);
  const ticks: SectionTicks = Object.fromEntries(
    decisions.flatMap(({ id, on, by }) => (by === "required" || !rows.some((row) => row.id === id) ? [] : [[id, Object.hasOwn(changed, id) ? changed[id] === true : on]])),
  );
  const unanswered = [...new Set(decisions.flatMap((one) => (one.by !== "required" && one.askField ? [nameOf(one.askField)] : [])))];
  const now = stopped ? (read?.() ?? null) : null;
  const reason = !stopped || !now ? null : stopped.by === "text" ? problemOf(now) : stopped.reason;
  const showStray = now?.showStray && problemOf(now) !== null ? now.showStray : null;
  const why = reason ? <PreviewStop reason={reason} onShow={showStray && (() => (setAsking(null), showStray()))} /> : pdf.ready ? <PdfReadyLink url={pdf.ready} onOpen={pdf.clear} /> : null;
  return (
    <>
      <Button icon="eye" disabled={busy} onClick={() => void press()}>
        {pdf.busy && !asking ? "Making the PDF…" : "Preview PDF"}
      </Button>
      {asking ? null : why}
      <Dialog open={asking !== null} onClose={() => setAsking(null)} label="Preview PDF" keepWhenTyped>
        <h2>Preview PDF</h2>
        <p>Tick the sections to print. The preview shows the template as it is on your screen, with the sample company.</p>
        <div className="list">
          {rows.map((section) => (
            <label key={section.id} className="li wiz-pick">
              <input
                type="checkbox"
                checked={section.use === "required" || ticks[section.id] === true}
                disabled={section.use === "required"}
                onChange={(event) => setChanged({ ...changed, [section.id]: event.target.checked })}
              />
              <span className="a">
                <b>{sectionLabel(section.title)}</b>
                <span>{describeSectionUse(section, nameOf)}</span>
              </span>
            </label>
          ))}
        </div>
        {decisions.some((one) => one.by === "rule") ? <p className="foot-note">A section with a rule starts as the rule decides for the sample company.</p> : null}
        {unanswered.length > 0 ? <p className="foot-note">The sample company has no answer for {unanswered.join(", ")}, so a section with that rule starts as it is set in the template.</p> : null}
        {why}
        <div className="acts end">
          <Button onClick={() => setChanged({})}>Reset ticks</Button>
          <Button variant="primary" icon="eye" disabled={busy} onClick={() => asking && void print(asking.screen, ticks)}>
            {pdf.busy ? "Making the PDF…" : "Open preview"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
