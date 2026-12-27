"use client";

import { useContext, useRef, useState } from "react";
import { Button, Dialog, useToast } from "@/components/ui";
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
import { decidePreviewSectionsAction } from "../actions/decide-preview-sections-action";
import { TemplateScreenContext, type TemplateScreen } from "./template-screen-context";

export interface PreviewWithSectionsProps {
  /** Where the text is sent to be printed. */
  href: string;
}

type Asking = { screen: TemplateScreen; sections: SectionAttrs[]; decisions: SectionDecision[] };

// Preview PDF: prints the template as it is on the screen, also what is not published yet. With sections, tick the ones to print, so each combination can be checked. The ticks start as the rules and
// defaults decide for the sample company, and the preview prints exactly what is ticked.
export function PreviewWithSections({ href }: PreviewWithSectionsProps) {
  const read = useContext(TemplateScreenContext);
  const { toast } = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState<SectionTicks>({});
  // The text goes along with the request: in a form, so that the PDF opens in a tab of its own like any other.
  const print = ({ doc, pageSize }: TemplateScreen, ticks: SectionTicks) => {
    const sent: Record<string, string> = { contentJson: JSON.stringify(dropEmptyLooks(doc)), pageSize, ticks: sectionTicksQuery(ticks) };
    for (const input of form.current!.querySelectorAll("input")) input.value = sent[input.name] ?? "";
    form.current!.submit();
  };
  const press = async () => {
    if (!read || busy) return;
    const screen = read();
    // The editor's attributes are objects without a prototype, which the server refuses: as text and back they are plain.
    const sections = JSON.parse(JSON.stringify(listSections(dropEmptyLooks(screen.doc)).map(({ attrs }) => attrs))) as SectionAttrs[];
    if (sections.length === 0) return print(screen, {});
    setBusy(true);
    const answer = await decidePreviewSectionsAction(sections).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Check your connection and try again." }));
    setBusy(false);
    if (!answer.ok) return toast(answer.error);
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
  return (
    <>
      <Button icon="eye" disabled={busy} onClick={() => void press()}>
        Preview PDF
      </Button>
      <form ref={form} hidden action={href} method="post" target="_blank">
        <input type="hidden" name="contentJson" />
        <input type="hidden" name="pageSize" />
        <input type="hidden" name="ticks" />
      </form>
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
        <div className="acts end">
          <Button onClick={() => setChanged({})}>Reset ticks</Button>
          <Button variant="primary" icon="eye" onClick={() => asking && print(asking.screen, ticks)}>
            Open preview
          </Button>
        </div>
      </Dialog>
    </>
  );
}
