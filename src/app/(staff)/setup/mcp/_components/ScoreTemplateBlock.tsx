import { SCORE_FIELD_MAPPING } from "@/lib/score/score-templates";
import { CopyTemplateButton } from "./CopyTemplateButton";

export interface ScoreTemplateBlockProps {
  title: string;
  template: string;
  closeWhenAnswered: "ON" | "OFF";
}

// One ready-made Score template as plain text, with its Copy button and the Score settings to choose with it.
export function ScoreTemplateBlock({ title, template, closeWhenAnswered }: ScoreTemplateBlockProps) {
  return (
    <div className="stack">
      <div className="row-center">
        <b>{title}</b>
        <CopyTemplateButton text={template} label={title + " template"} />
      </div>
      <p className="s" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{template}</p>
      <span className="foot-note">Map fields: {SCORE_FIELD_MAPPING}. Report back: Off. Close when answered: {closeWhenAnswered}.</span>
    </div>
  );
}
