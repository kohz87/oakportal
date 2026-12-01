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
}

// The settings tab: one card of facts about the form; "Edit settings" opens the editable name, description and tags.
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
      <FormSettingsSummary status={props.status} link={props.link} tags={props.tags} saveAndContinue={props.saveAndContinue} />
    </Card>
  );
}
