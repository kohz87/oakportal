"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { buttonClasses } from "@/components/ui/buttonClasses";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { sectionTicksQuery } from "@/lib/templates/sections/section-ticks-query";
import { ruleFieldLabel } from "../_lib/rule-field-label";

export interface PreviewWithSectionsProps {
  href: string;
  /** The sections as they were last saved: the preview prints the saved template. */
  sections: readonly SectionAttrs[];
}

// Preview PDF for a template with sections: tick the ones to print, so each combination can be checked. Only what was ticked by hand is sent;
// the rest follows its rule and default, as in a real document.
export function PreviewWithSections({ href, sections }: PreviewWithSectionsProps) {
  const [open, setOpen] = useState(false);
  const [ticks, setTicks] = useState<SectionTicks>({});
  return (
    <>
      <Button icon="eye" onClick={() => setOpen(true)}>
        Preview PDF
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Preview PDF" keepWhenTyped>
        <h2>Preview PDF</h2>
        <p>Tick the sections to print. The preview shows the template as last saved, with the sample company.</p>
        <div className="stack">
          {sections.map((section) => (
            <label key={section.id} className="check-row">
              <input
                type="checkbox"
                checked={section.use === "required" || (Object.hasOwn(ticks, section.id) ? ticks[section.id] : section.use === "on")}
                disabled={section.use === "required"}
                onChange={(event) => setTicks({ ...ticks, [section.id]: event.target.checked })}
              />
              <span>
                {sectionLabel(section.title)}
                <span className="tpl-sec-use">{describeSectionUse(section, ruleFieldLabel)}</span>
              </span>
            </label>
          ))}
        </div>
        {sections.some((section) => section.use !== "required" && section.rule) ? (
          <p className="foot-note">A section with a rule follows the sample company until you change its tick.</p>
        ) : null}
        <div className="acts end">
          <Button onClick={() => setTicks({})}>Reset ticks</Button>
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
