import { formatIntakeFieldValue } from "@/server/intake/format-intake-field-value";
import { NOT_ON_FILE } from "@/server/intake/format-intake-value";
import { BIZFILE_EDITABLE_FIELDS } from "@/server/intake/bizfile-editable-fields";
import { isAgentWriteField } from "@/server/intake/is-agent-write-field";
import type { IntakeFieldView } from "@/server/intake/get-intake-item";
import { cx } from "@/components/ui/cx";
import { IntakeDecisionButtons } from "./IntakeDecisionButtons";
import { IntakeFieldEdit } from "./IntakeFieldEdit";

export interface IntakeFieldRowProps {
  field: IntakeFieldView;
  open: boolean;
  // A BizFile reading: a new company from it starts accepted like the rest of its fields, and its details can be corrected.
  fromBizfile: boolean;
  // Whether the person may correct the details (only people who may add companies are offered Edit).
  canEdit?: boolean;
}

// One change: the label, what is on file now (struck through once accepted) and the incoming value.
// A new company has nothing on file, so its rows show only what was read.
export function IntakeFieldRow({ field, open, fromBizfile, canEdit = false }: IntakeFieldRowProps) {
  const isNewCompany = field.fieldKey.startsWith("newCompany.");
  const readFromBizfile = isNewCompany && fromBizfile;
  const now = formatIntakeFieldValue(field.fieldKey, field.currentValue);
  // Plain data changes start on Accept (as in the mockup); nothing is saved until Apply is clicked. Changes an agent wants to
  // write (tasks, merges, officers, deadlines) start undecided and need their own Accept.
  const shown = field.decision === "PENDING" && open && !isAgentWriteField(field.fieldKey, fromBizfile) ? "ACCEPTED" : field.decision;
  const struck = shown === "ACCEPTED" && now !== NOT_ON_FILE;
  const editable = open && fromBizfile && canEdit && (BIZFILE_EDITABLE_FIELDS as readonly string[]).includes(field.fieldKey);
  return (
    <div className={cx("intake-field", shown === "REJECTED" && "is-rejected")}>
      <b className="intake-field-label">{field.label}</b>
      {isNewCompany || field.filledByAutomation ? null : (
        <span className="intake-value">
          <span>Now</span>
          <span className={cx(struck && "is-struck")}>{now}</span>
        </span>
      )}
      <span className="intake-value">
        <span>{readFromBizfile ? "Read from the BizFile" : "Incoming"}</span>
        <b className="intake-incoming">{formatIntakeFieldValue(field.fieldKey, field.incomingValue)}</b>
        {editable ? (
          <IntakeFieldEdit fieldId={field.id} fieldKey={field.fieldKey} label={field.label} value={typeof field.incomingValue === "string" ? field.incomingValue : ""} />
        ) : null}
      </span>
      {field.filledByAutomation ? (
        <span className="foot-note">Filled in by the automation</span>
      ) : (
        <IntakeDecisionButtons fieldId={field.id} decision={shown} disabled={!open} />
      )}
    </div>
  );
}
