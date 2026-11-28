"use client";

import { useState } from "react";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { MILESTONE_TYPE_OPTIONS } from "../_lib/milestone-options";
import type { RecurrenceDraft } from "../_lib/recurrence-draft";
import { DEFAULT_SIMPLE_EXPRESSION, type SimpleExpressionDraft } from "../_lib/simple-expression-draft";
import { MilestoneSimpleFields } from "./MilestoneSimpleFields";
import { RecurrenceFields } from "./RecurrenceFields";

// The fields for a rule built from scratch. The controlled choices are mirrored into hidden inputs for the form.
export function NewRuleScratchFields({ invalid }: { invalid: ReadonlySet<string> }) {
  const bad = (key: string) => (invalid.has(key) ? true : undefined);
  const [recurrence, setRecurrence] = useState<RecurrenceDraft>({ kind: "ANNUALLY", interval: "1" });
  const [simple, setSimple] = useState<SimpleExpressionDraft>({ ...DEFAULT_SIMPLE_EXPRESSION });
  return (
    <div className="stack form-gap">
      <Field label="Rule name">
        <TextInput name="name" required aria-invalid={bad("name")} />
      </Field>
      <Field label="Description">
        <TextArea name="description" rows={2} />
      </Field>
      <RecurrenceFields value={recurrence} onChange={setRecurrence} />
      <h3>First date to track</h3>
      <Field label="Name">
        <TextInput name="milestoneName" required aria-invalid={bad("milestoneName")} />
      </Field>
      <Field label="Type">
        <SelectInput name="milestoneType" options={MILESTONE_TYPE_OPTIONS} defaultValue="STATUTORY" />
      </Field>
      <MilestoneSimpleFields value={simple} onChange={setSimple} />
      <details className="fold-more" open={bad("code") || bad("milestoneKey") ? true : undefined}>
        <summary>Reference names (made from the names above)</summary>
        <div className="stack form-gap">
          <p className="foot-note">Left blank, these are made from the names above.</p>
          <Field label="Rule reference (optional)">
            <TextInput name="code" autoComplete="off" aria-invalid={bad("code")} />
          </Field>
          <Field label="Date reference (optional)">
            <TextInput name="milestoneKey" autoComplete="off" aria-invalid={bad("milestoneKey")} />
          </Field>
        </div>
      </details>
      <input type="hidden" name="recurrenceKind" value={recurrence.kind} />
      <input type="hidden" name="recurrenceInterval" value={recurrence.interval} />
      <input type="hidden" name="expressionKind" value={simple.kind} />
      <input type="hidden" name="day" value={simple.day} />
      <input type="hidden" name="month" value={simple.month} />
      <input type="hidden" name="sourceField" value={simple.source} />
      <input type="hidden" name="amount" value={simple.amount} />
    </div>
  );
}
