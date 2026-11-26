import Link from "next/link";
import { Pill } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { formatDate } from "@/lib/time/format";
import { FORM_STATUS_LABEL, formStatusTone } from "../_lib/form-status-tone";

export interface FormListCardProps {
  id: string;
  title: string;
  status: FormStatus;
  tags: string[];
  fieldCount: number;
  submissionsCount: number;
  updatedAt: Date;
}

// One form in the forms list: status, counts and when it last changed. The whole card opens the form.
export function FormListCard(props: FormListCardProps) {
  return (
    <Link href={"/documents/forms/" + props.id} className="card" style={{ color: "inherit", textDecoration: "none" }}>
      <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <Pill tone={formStatusTone(props.status)}>{FORM_STATUS_LABEL[props.status]}</Pill>
        <Pill tone="grey">{props.fieldCount + " fields"}</Pill>
        <Pill tone="grey">{props.submissionsCount + (props.submissionsCount === 1 ? " response" : " responses")}</Pill>
      </span>
      <b style={{ fontSize: 15 }}>{props.title}</b>
      <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
        {"Updated " + formatDate(props.updatedAt) + (props.tags.length > 0 ? " · tags " + props.tags.join(", ") : "")}
      </span>
    </Link>
  );
}
