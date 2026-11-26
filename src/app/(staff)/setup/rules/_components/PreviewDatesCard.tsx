"use client";

import { useActionState } from "react";
import { Button, Card, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import type { PreviewData } from "../_lib/preview-cycle";
import { previewRuleAction } from "../actions/preview-rule-action";
import { FormErrorList } from "./FormErrorList";
import { PreviewResults } from "./PreviewResults";

export interface PreviewDatesCardProps {
  ruleId: string;
  versionId: string | null;
  versionLabel: string;
}

// Runs the date rules on sample inputs. Nothing is saved; the draft is read as it was last saved.
export function PreviewDatesCard({ ruleId, versionId, versionLabel }: PreviewDatesCardProps) {
  const [state, formAction, pending] = useActionState<ActionState<PreviewData>, FormData>(previewRuleAction, null);
  return (
    <Card title="Preview dates" subtitle={versionLabel + ". Save the draft first to preview your latest changes."}>
      <form action={formAction} className="stack">
        <input type="hidden" name="ruleId" value={ruleId} />
        <input type="hidden" name="versionId" value={versionId ?? ""} />
        <div className="row">
          <Field label="Period start">
            <TextInput type="date" name="periodStart" required />
          </Field>
          <Field label="Period end">
            <TextInput type="date" name="periodEnd" required />
          </Field>
        </div>
        <div className="row">
          <Field label="Financial year end, day">
            <TextInput type="number" name="fyeDay" min={1} max={31} />
          </Field>
          <Field label="Financial year end, month">
            <TextInput type="number" name="fyeMonth" min={1} max={12} />
          </Field>
          <Field label="Incorporation date">
            <TextInput type="date" name="incorporationDate" />
          </Field>
        </div>
        <FormErrorList state={state} />
        <div className="acts">
          <Button type="submit" icon="clock" disabled={pending}>Preview dates</Button>
        </div>
      </form>
      {state && state.ok ? <PreviewResults occurrences={state.occurrences} /> : null}
    </Card>
  );
}
