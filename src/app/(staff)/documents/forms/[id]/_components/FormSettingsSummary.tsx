import { KeyValue, Pill } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { FORM_STATUS_LABEL } from "../../_lib/form-status-tone";

export interface FormSettingsSummaryProps {
  status: FormStatus;
  link: string;
  tags: string[];
  saveAndContinue: boolean;
  /** How many days a saved draft is kept for this form. */
  draftDays: number;
}

// The fixed facts about the form, as the settings tab shows them. Changing them has its own screens.
export function FormSettingsSummary({ status, link, tags, saveAndContinue, draftDays }: FormSettingsSummaryProps) {
  return (
    <KeyValue
      pairs={[
        ["Status", <Pill key="status" tone={status === "PUBLISHED" ? "green" : "grey"}>{FORM_STATUS_LABEL[status]}</Pill>],
        ["Link", status === "PUBLISHED" ? link : "Not shared until the form is published"],
        ["Access", "Public link with email check"],
        ["Save and continue later", saveAndContinue ? "On · drafts kept " + draftDays + (draftDays === 1 ? " day" : " days") : "Off"],
        ["File uploads", "PDF, PNG, JPEG, DOCX and XLSX, up to 25 MB"],
        ["Send to intake inbox", "On, for answers that update a company or contact"],
        ["Tags", tags.length > 0 ? tags.join(", ") : "None"],
      ]}
    />
  );
}
