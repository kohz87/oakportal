import { formatIntakeValue, NOT_ON_FILE } from "@/server/intake/format-intake-value";
import type { IntakeFieldView } from "@/server/intake/get-intake-item";
import { cx } from "@/components/ui/cx";
import { IntakeDecisionButtons } from "./IntakeDecisionButtons";

export interface IntakeFieldRowProps {
  field: IntakeFieldView;
  open: boolean;
}

// One change: the label, what is on file now (struck through once accepted) and the incoming value.
export function IntakeFieldRow({ field, open }: IntakeFieldRowProps) {
  const now = formatIntakeValue(field.currentValue);
  const struck = field.decision === "ACCEPTED" && now !== NOT_ON_FILE;
  return (
    <div className={cx("intake-field", field.decision === "REJECTED" && "is-rejected")}>
      <b className="intake-field-label">{field.label}</b>
      <span className="intake-value">
        <span>Now</span>
        <span className={cx(struck && "is-struck")}>{now}</span>
      </span>
      <span className="intake-value">
        <span>Incoming</span>
        <b className="intake-incoming">{formatIntakeValue(field.incomingValue)}</b>
      </span>
      <IntakeDecisionButtons fieldId={field.id} decision={field.decision} disabled={!open} />
    </div>
  );
}
