import { Field, TextArea, TogglePill } from "@/components/ui";

export interface AiReviewStepFieldsProps {
  customContext: string;
  includeAttachmentNames: boolean;
  readOnly: boolean;
  onChange: (patch: { customContext?: string; includeAttachmentNames?: boolean }) => void;
}

// The settings of an AI review step: optional instructions for the AI, and whether the names of attached files are listed to it. The contents
// of attached files are never read by this step.
export function AiReviewStepFields({ customContext, includeAttachmentNames, readOnly, onChange }: AiReviewStepFieldsProps) {
  return (
    <div className="stack">
      <Field label="Your own instructions (optional)">
        <TextArea
          aria-label="Your own instructions for the AI review"
          rows={3}
          maxLength={10000}
          disabled={readOnly}
          value={customContext}
          onChange={(event) => onChange({ customContext: event.target.value })}
        />
      </Field>
      <TogglePill
        label="Tell the AI the names of attached files"
        description="It does not read what is in them."
        checked={includeAttachmentNames}
        disabled={readOnly}
        onChange={(checked) => onChange({ includeAttachmentNames: checked })}
      />
    </div>
  );
}
