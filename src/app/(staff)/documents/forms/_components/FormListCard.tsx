import Link from "next/link";
import { Pill } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { formatRelativeDate } from "@/lib/time/format";
import { FORM_STATUS_LABEL, formStatusTone } from "../_lib/form-status-tone";

export interface FormListCardProps {
  id: string;
  title: string;
  status: FormStatus;
  tags: string[];
  fieldCount: number;
  submissionsCount: number;
  updatedAt: Date;
  completion: number | null;
  warning: boolean;
}

// One form in the forms list: status, counts, completion and when it last changed. The whole card opens the form.
export function FormListCard(props: FormListCardProps) {
  return (
    <Link href={"/documents/forms/" + props.id} className="card frm-card">
      <span className="frm-pills">
        <Pill tone={formStatusTone(props.status)}>{FORM_STATUS_LABEL[props.status]}</Pill>
        <Pill tone="grey">{props.fieldCount + " fields"}</Pill>
        <Pill tone="grey">{props.submissionsCount + (props.submissionsCount === 1 ? " response" : " responses")}</Pill>
        <Pill tone="grey">{(props.completion === null ? "–" : props.completion + "%") + " completion"}</Pill>
        {props.warning ? <Pill tone="amber">Warning</Pill> : null}
      </span>
      <b className="frm-title" title={props.title}>{props.title}</b>
      <span className="frm-meta">
        {"Updated " + formatRelativeDate(props.updatedAt) + (props.tags.length > 0 ? " · tags " + props.tags.join(", ") : "")}
      </span>
    </Link>
  );
}
