"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Card, DateInput, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import type { ActionState } from "../../../_shared/action-result";
import type { PreviewData } from "../_lib/preview-cycle";
import { previewRuleAction } from "../actions/preview-rule-action";
import { PreviewResults } from "./PreviewResults";

export interface PreviewDatesCardProps {
  ruleId: string;
  versionId: string | null;
  versionLabel: string;
}

// Runs the date rules on sample inputs. Nothing is saved; the draft is read as it was last saved.
export function PreviewDatesCard({ ruleId, versionId, versionLabel }: PreviewDatesCardProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState<PreviewData>>(previewRuleAction, null);
  // The messages keep the server's own keys (sample.periodStart, financialYearEnd), so clearing one counts it off the summary.
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <Card title="Preview dates" subtitle={versionLabel + ". Save the draft first to preview your latest changes."}>
      <form {...formProps} className="stack">
        <input type="hidden" name="ruleId" value={ruleId} />
        <input type="hidden" name="versionId" value={versionId ?? ""} />
        <div className="form-grid">
          <Field label="Period start">
            <DateInput name="periodStart" todayShortcut={false} required />
            <FieldMessages name="sample.periodStart" messages={errors["sample.periodStart"]} />
          </Field>
          <Field label="Period end">
            <DateInput name="periodEnd" todayShortcut={false} required />
            <FieldMessages name="sample.periodEnd" messages={errors["sample.periodEnd"]} />
          </Field>
          <Field label="Financial year end, day">
            <TextInput type="number" name="fyeDay" min={1} max={31} />
            <FieldMessages name="financialYearEnd" messages={errors.financialYearEnd} />
          </Field>
          <Field label="Financial year end, month">
            <TextInput type="number" name="fyeMonth" min={1} max={12} />
          </Field>
          <Field label="Incorporation date">
            <DateInput name="incorporationDate" todayShortcut={false} />
            <FieldMessages name="sample.incorporationDate" messages={errors["sample.incorporationDate"]} />
          </Field>
        </div>
        <FormError state={state} shownKeys={["sample.periodStart", "sample.periodEnd", "financialYearEnd", "sample.incorporationDate"]} />
        <div className="acts">
          <Button type="submit" icon="clock" disabled={blocked}>Preview dates</Button>
        </div>
      </form>
      {state && state.ok ? <PreviewResults occurrences={state.occurrences} /> : null}
    </Card>
  );
}
