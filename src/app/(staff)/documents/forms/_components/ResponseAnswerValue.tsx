import type { ReactNode } from "react";
import type { FormFieldType } from "@/generated/prisma/client";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { describeNameCheckForStaff } from "@/lib/forms/name-check/describe-name-check-for-staff";
import { formatNameCheckDataAsOf } from "@/lib/forms/name-check/format-name-check-data-as-of";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { answerDisplay } from "../_lib/answer-display";

export interface ResponseAnswerValueProps {
  field: { key: string; label: string | null; type: FormFieldType; options?: unknown; validation?: unknown };
  value: unknown;
  fields: readonly { key: string; options?: unknown }[];
  /** Every answer of the response, so a dropdown whose choices come from a repeating section shows the person's name. */
  answers?: Record<string, unknown>;
  /** The name check made when the response was sent, for a company name question. */
  nameCheck?: NameCheckResultValue;
}

// One stored answer as staff see it. A drawn signature (a PNG or JPEG data URL) shows as the image, with alt text; anything
// else is text, never raw base64.
export function ResponseAnswerValue({ field, value, fields, answers, nameCheck }: ResponseAnswerValueProps): ReactNode {
  const image = field.type === "SIGNATURE" ? readSignatureImage(value) : null;
  if (image) {
    return (
      <figure className="frm-signature">
        {/* eslint-disable-next-line @next/next/no-img-element -- a stored data URL, nothing to optimise */}
        <img src={image.dataUrl} alt={"Signature of the person who filled in the form: " + (field.label?.trim() || field.key)} loading="lazy" />
      </figure>
    );
  }
  const text = answerDisplay(value, field, fields, answers);
  if (field.type !== "COMPANY_NAME_CHECK" || !nameCheck) return text;
  const outcome = describeNameCheckForStaff(nameCheck.assessment, nameCheck.reasonCodes);
  const dataAsOf = formatNameCheckDataAsOf(nameCheck.dataAsOf);
  return (
    <>
      {text}
      <span className="foot-note"> Name check: {outcome}{dataAsOf ? " (" + dataAsOf + ")" : ""}</span>
      {nameCheck.records.length > 0 && (
        <ul className="foot-note">
          {nameCheck.records.map((record, index) => (
            <li key={(record.uen || "record") + "-" + index}>
              {record.entityName || "-"}
              {record.uen ? " (UEN " + record.uen + ")" : ""}
              {record.matchType === "IDENTICAL" ? ", identical" : record.matchType === "SIMILAR_WARNING" ? ", similar" : ""}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
