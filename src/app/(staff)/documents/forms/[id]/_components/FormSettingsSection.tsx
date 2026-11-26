import { Card } from "@/components/ui";
import { FormSettingsForm } from "./FormSettingsForm";
import { FormSettingsSummary } from "./FormSettingsSummary";
import type { FormStatus } from "@/generated/prisma/enums";

export interface FormSettingsSectionProps {
  formId: string;
  title: string;
  description: string;
  tags: string[];
  status: FormStatus;
  link: string;
}

// The settings tab: the facts about the form, then the editable name, description and tags.
export function FormSettingsSection(props: FormSettingsSectionProps) {
  return (
    <div className="row">
      <Card title="Settings" className="grow">
        <FormSettingsSummary status={props.status} link={props.link} tags={props.tags} />
      </Card>
      <Card title="Edit details" className="grow">
        <FormSettingsForm formId={props.formId} title={props.title} description={props.description} tags={props.tags.join(", ")} />
      </Card>
    </div>
  );
}
