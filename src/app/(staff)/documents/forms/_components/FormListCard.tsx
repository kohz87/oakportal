import Link from "next/link";
import { ClipText, Pill } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { newFormResponsesLabel } from "@/lib/labels/new-form-responses-label";
import { formatDate, formatRelativeDate } from "@/lib/time/format";
import { completionText } from "../_lib/completion-text";
import { fieldCountText } from "../_lib/field-count-text";
import { FORM_STATUS_LABEL, formStatusTone } from "../_lib/form-status-tone";

export interface FormListCardProps {
  id: string;
  title: string;
  status: FormStatus;
  tags: string[];
  fieldCount: number;
  submissionsCount: number;
  updatedAt: Date;
  description: string | null;
  createdAt: Date;
  completion: number | null;
  warning: boolean;
  /** Responses waiting for review: the numbers behind the Forms tab badge. */
  newResponses?: number;
}

// One form in the forms list: status, counts, completion, description, and when it was made and last changed. The whole card opens the form.
export function FormListCard(props: FormListCardProps) {
  return (
    <Link href={"/documents/forms/" + props.id} className="card frm-card">
      <span className="frm-pills">
        <Pill tone={formStatusTone(props.status)}>{FORM_STATUS_LABEL[props.status]}</Pill>
        <Pill tone="grey">{fieldCountText(props.fieldCount)}</Pill>
        <Pill tone="grey">{props.submissionsCount + (props.submissionsCount === 1 ? " response" : " responses")}</Pill>
        {props.submissionsCount > 0 ? <Pill tone="grey">{completionText(props.submissionsCount, props.completion)}</Pill> : null}
        {props.newResponses ? (
          <Pill tone="blue" title={props.newResponses + " " + newFormResponsesLabel(props.newResponses)}>
            {props.newResponses + " new"}
            <span className="sr-only"> {newFormResponsesLabel(props.newResponses).replace(/^new /, "")}</span>
          </Pill>
        ) : null}
        {props.warning ? <Pill tone="amber">Warning</Pill> : null}
      </span>
      <b className="frm-title" title={props.title}>{props.title}</b>
      {props.description ? <ClipText className="frm-meta" text={props.description} /> : null}
      <span className="frm-meta">
        {"Created " + formatDate(props.createdAt) + " · Updated " + formatRelativeDate(props.updatedAt) + (props.tags.length > 0 ? " · tags " + props.tags.join(", ") : "")}
      </span>
    </Link>
  );
}
