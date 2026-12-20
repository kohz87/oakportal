import type { ReactNode } from "react";
import type { FormFieldType } from "@/generated/prisma/client";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { answerDisplay } from "../_lib/answer-display";

export interface ResponseAnswerValueProps {
  field: { key: string; label: string | null; type: FormFieldType; options?: unknown; validation?: unknown };
  value: unknown;
  fields: readonly { key: string; options?: unknown }[];
  /** Every answer of the response, so a dropdown whose choices come from a repeating section shows the person's name. */
  answers?: Record<string, unknown>;
}

// One stored answer as staff see it. A drawn signature (a PNG or JPEG data URL) shows as the image, with alt text; anything
// else is text, never raw base64.
export function ResponseAnswerValue({ field, value, fields, answers }: ResponseAnswerValueProps): ReactNode {
  const image = field.type === "SIGNATURE" ? readSignatureImage(value) : null;
  if (image) {
    return (
      <figure className="frm-signature">
        {/* eslint-disable-next-line @next/next/no-img-element -- a stored data URL, nothing to optimise */}
        <img src={image.dataUrl} alt={"Signature of the person who filled in the form: " + (field.label?.trim() || field.key)} loading="lazy" />
      </figure>
    );
  }
  return answerDisplay(value, field, fields, answers);
}
