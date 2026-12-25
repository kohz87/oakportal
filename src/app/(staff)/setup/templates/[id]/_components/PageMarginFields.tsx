"use client";

import { Field, SelectInput } from "@/components/ui";
import { MARGIN_SIDES } from "@/lib/templates/margins/margin-sides";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { MarginBox } from "./MarginBox";

export interface PageMarginFieldsProps {
  /** null: the workspace's. */
  value: PageMargins | null;
  workspace: PageMargins;
  onChange: (margins: PageMargins | null) => void;
}

// Part of the document, not of the form around them, as the font of the page is (PageLetterFields.tsx).
const NO_FORM = "document-text";
const LABELS = { top: "Top (mm)", right: "Right (mm)", bottom: "Bottom (mm)", left: "Left (mm)" } as const;

// The page margins of the template: the workspace's, or its own, one box for each side. The letterhead stays where the workspace has it; only the text moves.
export function PageMarginFields({ value, workspace, onChange }: PageMarginFieldsProps) {
  const { top, right, bottom, left } = workspace;
  const sizes = [top, right, bottom, left];
  const short = sizes.every((mm) => mm === top) ? top : sizes.join(", ");
  return (
    <>
      <Field label="Page margins">
        <SelectInput
          form={NO_FORM}
          value={value ? "own" : "workspace"}
          onChange={(event) => onChange(event.target.value === "own" ? { top, right, bottom, left } : null)}
          options={[{ value: "workspace", label: "Workspace (" + short + " mm)" }, { value: "own", label: "Set for this template" }]}
        />
      </Field>
      {value ? (
        <div className="tpl-margins" role="group" aria-label="Page margins of this template">
          {MARGIN_SIDES.map((side) => (
            <MarginBox key={side} label={LABELS[side]} value={value[side]} form={NO_FORM} onPick={(mm) => onChange({ ...value, [side]: mm })} />
          ))}
        </div>
      ) : null}
    </>
  );
}
