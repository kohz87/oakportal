"use client";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { fieldLabel } from "@/lib/labels/field-label";
import { templateVersionText } from "../_lib/template-version-text";
import type { WizardTemplate } from "../_lib/wizard-types";
import { GeneratedPdfPreview } from "../../generated/[id]/_components/GeneratedPdfPreview";

export interface TemplatePreviewProps {
  /** Null while nothing is looked at. */
  template: WizardTemplate | null;
  /** Why it cannot be added now, as its row says; null when it can. */
  attention: string | null;
  isPicked: boolean;
  onToggle: () => void;
  onClose: () => void;
}

// A template before it is added to the batch: its paper with the sample company, which version it is and since when, and Add. A Word template has no paper here before it is filled.
export function TemplatePreview({ template, attention, isPicked, onToggle, onClose }: TemplatePreviewProps) {
  return (
    <Dialog open={template !== null} onClose={onClose} label={template ? "Preview of " + template.name : undefined} keepWhenTyped>
      {template ? (
        <>
          <h2>{template.name}</h2>
          <p className="sub">{[fieldLabel(template.category), templateVersionText(template)].filter(Boolean).join(" · ")}</p>
          {template.wordTemplate ? (
            <p>This template is a Word file, so its text is not shown here. Its questions come at the third step, and the text once the document is made.</p>
          ) : (
            <>
              <p className="sub">Shown with a sample company. Your own company, people and dates come in when you fill it in.</p>
              <div className="template-preview">
                <GeneratedPdfPreview src={"/setup/templates/" + encodeURIComponent(template.id) + "/preview"} waiting="Making the preview…" failed="The preview could not be made. Close it and try again." />
              </div>
            </>
          )}
          {attention ? <p className="form-error">{attention}</p> : null}
          <div className="acts end">
            <Button onClick={onClose}>Close</Button>
            <Button
              variant="primary"
              icon={isPicked ? "check" : "plus"}
              disabled={attention !== null && !isPicked}
              onClick={() => {
                onToggle();
                onClose();
              }}
            >
              {isPicked ? "Remove from the batch" : "Add to the batch"}
            </Button>
          </div>
        </>
      ) : null}
    </Dialog>
  );
}
