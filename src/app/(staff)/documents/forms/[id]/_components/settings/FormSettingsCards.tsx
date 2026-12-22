import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { ClosingSettingsCard } from "./ClosingSettingsCard";
import { CompletionSettingsCard } from "./CompletionSettingsCard";
import { DraftSettingsCard } from "./DraftSettingsCard";
import { FileNameSettingsCard } from "./FileNameSettingsCard";
import { LookSettingsCard } from "./LookSettingsCard";
import { NotificationSettingsCard } from "./NotificationSettingsCard";
import { ResponseColumnsCard } from "./ResponseColumnsCard";

// The seven cards of the settings tab, in their order on the page.
export function FormSettingsCards(props: SettingsTabProps) {
  return (
    <div className="stack frm-space">
      <CompletionSettingsCard formId={props.formId} completion={props.completion} />
      <NotificationSettingsCard formId={props.formId} staffEmailOn={props.staffEmailOn} recipients={props.recipients} attachmentMode={props.attachmentMode} />
      <DraftSettingsCard formId={props.formId} saveAndContinue={props.saveAndContinue} autoDeleteDays={props.autoDeleteDays} />
      <ClosingSettingsCard formId={props.formId} acceptingResponses={props.acceptingResponses} closesAt={props.closesAt} />
      <LookSettingsCard formId={props.formId} hideLogo={props.hideLogo} hideFooter={props.hideFooter} />
      <FileNameSettingsCard formId={props.formId} pdfTemplate={props.pdfTemplate} questionKeys={props.questionKeys} fileNameQuestions={props.fileNameQuestions} uploadQuestions={props.uploadQuestions} />
      <ResponseColumnsCard formId={props.formId} answerable={props.answerable} summaryKeys={props.summaryKeys} unknownSummaryKeyCount={props.unknownSummaryKeyCount} />
    </div>
  );
}
