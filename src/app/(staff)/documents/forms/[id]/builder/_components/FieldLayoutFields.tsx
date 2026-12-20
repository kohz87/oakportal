"use client";

import { useState } from "react";
import { LAYOUT_WIDTHS, readLayoutWidth } from "@/server/forms/layout-width";
import { readInputType } from "@/lib/forms/input-type";
import { TogglePill } from "@/components/ui";
import type { EditableField } from "../_lib/editable-field";

// The width and new-row settings of one question in the field panel. A page break has no width: its label is the page's
// heading. A repeat marker has no layout of its own. The hidden layoutPosted marks that this panel posted its layout, so an
// older post without it never clears the new-row flag.
export function FieldLayoutFields({ field }: { field: EditableField }) {
  const input = readInputType(field.inputType);
  const [selected, setSelected] = useState<number>(readLayoutWidth(field.layoutWidth));
  if (input === "repeat_start" || input === "repeat_end") return null;
  if (field.isPageBreak) {
    return (
      <fieldset className="frm-layout">
        <legend>Page</legend>
        <p className="foot-note">The label is the page&apos;s heading. A blank label gives the page no heading.</p>
        <p className="foot-note">A page break with a rule is skipped when the rule is not met: its questions join the page before.</p>
      </fieldset>
    );
  }
  return (
    <fieldset className="frm-layout">
      <legend>Width</legend>
      <input type="hidden" name="layoutPosted" value="1" />
      <div className="seg frm-width" role="radiogroup" aria-label="Width">
        {LAYOUT_WIDTHS.map((width) => (
          <label key={width} className={"frm-width-opt" + (selected === width ? " on" : "")}>
            <input type="radio" name="layoutWidth" value={width} checked={selected === width} onChange={() => setSelected(width)} className="sr-only" />
            <span>{width + "%"}</span>
          </label>
        ))}
      </div>
      <TogglePill name="layoutBreakBefore" label="Start on a new row" description="Keep this question from joining the previous row." defaultChecked={field.breakBefore === true} />
      <p className="foot-note">Narrow questions sit side by side on screens 768px wide and over, and stack on phones.</p>
    </fieldset>
  );
}
