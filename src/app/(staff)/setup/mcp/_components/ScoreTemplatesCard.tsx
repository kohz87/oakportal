import { Card } from "@/components/ui";
import { SCORE_ASK_TEMPLATE, SCORE_WORK_TEAM_ADVICE, SCORE_WORK_TEMPLATE } from "@/lib/score/score-templates";
import { ScoreTemplateBlock } from "./ScoreTemplateBlock";

// Setup › MCP, under the Score triggers: the two ready-made Score templates (plain text, the same as docs/SCORE-SETUP.md)
// with the field mapping and the report-back settings to choose in Score.
export function ScoreTemplatesCard() {
  return (
    <Card title="Score templates" subtitle="Paste into the trigger in Score">
      <ScoreTemplateBlock title="Ask Score" template={SCORE_ASK_TEMPLATE} closeWhenAnswered="ON" />
      <ScoreTemplateBlock title="Oakportal work" template={SCORE_WORK_TEMPLATE} closeWhenAnswered="OFF" />
      <span className="foot-note">{SCORE_WORK_TEAM_ADVICE}</span>
    </Card>
  );
}
