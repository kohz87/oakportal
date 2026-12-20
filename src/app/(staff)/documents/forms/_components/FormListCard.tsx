import Link from "next/link";
import { ClipText, Pill } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { newFormResponsesLabel } from "@/lib/labels/new-form-responses-label";
import { formatDate, formatRelativeDate } from "@/lib/time/format";
import { FormCardMenu } from "./FormCardMenu";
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
  /** The public link; null for a form that is not published. */
  url: string | null;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

// One form in the forms list: status, counts, completion, description, and when it was made and last changed. The title is the
// link and stretches over the whole card; the menu sits above it (a button cannot live inside a link).
export function FormListCard(props: FormListCardProps) {
  return (
    <div className="card frm-card">
      <div className="frm-card-top">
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
        <span className="frm-card-menu">
          <FormCardMenu formId={props.id} title={props.title} status={props.status} url={props.url} canCreate={props.canCreate} canUpdate={props.canUpdate} canDelete={props.canDelete} />
        </span>
      </div>
      <Link href={"/documents/forms/" + props.id} className="frm-card-link">
        <b className="frm-title" title={props.title}>{props.title}</b>
      </Link>
      {props.description ? <ClipText className="frm-meta" text={props.description} /> : null}
      <span className="frm-meta">
        {"Created " + formatDate(props.createdAt) + " · Updated " + formatRelativeDate(props.updatedAt) + (props.tags.length > 0 ? " · tags " + props.tags.join(", ") : "")}
      </span>
    </div>
  );
}
