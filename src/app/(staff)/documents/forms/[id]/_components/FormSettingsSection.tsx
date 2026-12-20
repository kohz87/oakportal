import { Card } from "@/components/ui";
import { FormSettingsForm } from "./FormSettingsForm";
import { FormSettingsSummary } from "./FormSettingsSummary";
import { EditSettingsButton } from "./EditSettingsButton";
import type { FormStatus } from "@/generated/prisma/enums";

export interface FormSettingsSectionProps {
  formId: string;
  title: string;
  description: string;
  tags: string[];
  status: FormStatus;
  link: string;
  saveAndContinue: boolean;
  draftDays: number;
}

// The settings tab's first card: facts about the form; "Edit settings" opens the editable name, description and tags. The cards
// for the thank-you page, staff emails, drafts, closing and the rest come below it (FormSettingsCards).
export function FormSettingsSection(props: FormSettingsSectionProps) {
  return (
    <Card
      title="Settings"
      actions={
        <span className="acts">
          <EditSettingsButton>
          <FormSettingsForm formId={props.formId} title={props.title} description={props.description} tags={props.tags.join(", ")} />
          </EditSettingsButton>
        </span>
      }
    >
      <FormSettingsSummary status={props.status} link={props.link} tags={props.tags} saveAndContinue={props.saveAndContinue} draftDays={props.draftDays} />
    </Card>
  );
}
