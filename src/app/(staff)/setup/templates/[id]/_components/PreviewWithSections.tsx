"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { ownValue } from "@/lib/own-value";
import type { SectionDecision, SectionTicks } from "@/lib/templates/sections/decide-sections";
import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { groupAttrs } from "@/lib/templates/sections/parts/group-attrs";
import { groupParts } from "@/lib/templates/sections/parts/group-parts";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { sectionTicksQuery } from "@/lib/templates/sections/section-ticks-query";

export interface PreviewWithSectionsProps {
  href: string;
  /** The sections as they were last published: the preview prints the published template. */
  sections: readonly SectionAttrs[];
  /** What prints for the sample company before anything is ticked by hand, one for each section. */
  decisions: readonly SectionDecision[];
  /** What the fields of the template are called, by key. */
  names?: Readonly<Record<string, string>>;
}

// Preview PDF for a template with sections: tick the ones to print, so each combination can be checked. The ticks start as the rules and
// defaults decide for the sample company, and the preview prints exactly what is ticked.
export function PreviewWithSections({ href, sections, decisions, names = {} }: PreviewWithSectionsProps) {
  const nameOf = (key: string) => ownValue(names, key) ?? ruleFieldLabel(key);
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState<SectionTicks>({});
  // What stands under a numbered heading goes with it, so it has no tick of its own.
  const rows = groupParts(sections, (one) => one).map(groupAttrs);
  const ticks: SectionTicks = Object.fromEntries(
    decisions.flatMap(({ id, on, by }) => (by === "required" || !rows.some((row) => row.id === id) ? [] : [[id, Object.hasOwn(changed, id) ? changed[id] === true : on]])),
  );
  const unanswered = [...new Set(decisions.flatMap((one) => (one.by !== "required" && one.askField ? [nameOf(one.askField)] : [])))];
  return (
    <>
      <Button icon="eye" onClick={() => setOpen(true)}>
        Preview PDF
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Preview PDF" keepWhenTyped>
        <h2>Preview PDF</h2>
        <p>Tick the sections to print. The preview shows the template as last published, with the sample company.</p>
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
          {/* A plain link on purpose: the preview builds a PDF in Chromium, so it must never be prefetched. */}
          <a href={href + sectionTicksQuery(ticks)} target="_blank" rel="noopener" className={buttonClasses({ variant: "primary" })}>
            <Icon name="eye" size={16} />
            Open preview
          </a>
        </div>
      </Dialog>
    </>
  );
}
