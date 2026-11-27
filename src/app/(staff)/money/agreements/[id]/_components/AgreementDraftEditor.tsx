"use client";

import { useActionState, useState } from "react";
import { Button, Card, Field, TextInput } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { buildDraftPayload, type DraftState } from "@/app/(staff)/money/agreements/_lib/build-draft-payload";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import { draftStateFromView } from "../_lib/draft-state-from-view";
import { updateAgreementDraftAction } from "../actions/update-agreement-draft-action";

// Edits a draft: dates and term, each service's start date and field values, and each fee's amount. The whole state
// is posted as JSON; the server checks it again.
export function AgreementDraftEditor({ view }: { view: AgreementView }) {
  const [draft, setDraft] = useState<DraftState>(() => draftStateFromView(view));
  const [result, formAction, pending] = useActionState<ActionState, FormData>(updateAgreementDraftAction, null);
  const built = buildDraftPayload(view, draft);
  const labels = new Map(view.items.flatMap((item) => item.requiredFields.map((field) => [field.key, field.label ?? field.key] as const)));

  const setItem = (index: number, change: (item: DraftState["items"][number]) => DraftState["items"][number]) =>
    setDraft((current) => ({ ...current, items: current.items.map((item, i) => (i === index ? change(item) : item)) }));

  return (
    <Card title="Edit draft" subtitle="Save after each change; the letter and signing use the saved draft">
      <form action={formAction} className="money-form">
        <input type="hidden" name="agreementId" value={view.id} />
        <input type="hidden" name="payload" value={"payload" in built ? JSON.stringify(built.payload) : ""} />
        <div className="grid min-200">
          <Field label="Agreement date">
            <TextInput type="date" value={draft.agreementDate} onChange={(e) => setDraft({ ...draft, agreementDate: e.target.value })} />
          </Field>
          <Field label="Effective date (blank: on signing)">
            <TextInput type="date" value={draft.effectiveDate} onChange={(e) => setDraft({ ...draft, effectiveDate: e.target.value })} />
          </Field>
          <Field label="Term in months">
            <TextInput type="number" min={1} max={120} value={draft.termMonths} onChange={(e) => setDraft({ ...draft, termMonths: e.target.value })} />
          </Field>
        </div>
        {draft.items.map((item, index) => {
          const view_ = view.items[index];
          return (
            <section key={item.id} className="card money-flat">
              <h3>{view_?.variantName ?? "Service"}</h3>
              <div className="grid min-200">
                <Field label="Starts">
                  <TextInput type="date" value={item.startDate} onChange={(e) => setItem(index, (cur) => ({ ...cur, startDate: e.target.value }))} />
                </Field>
                {Object.keys(item.fieldValues).map((key) => (
                  <Field key={key} label={labels.get(key) ?? key}>
                    <TextInput
                      value={item.fieldValues[key] ?? ""}
                      onChange={(e) => setItem(index, (cur) => ({ ...cur, fieldValues: { ...cur.fieldValues, [key]: e.target.value } }))}
                    />
                  </Field>
                ))}
                {Object.keys(item.fieldValues).length === 0 ? <span aria-hidden="true" /> : null}
              </div>
              {item.fees.map((fee, feeIndex) => (
                <div key={fee.id} className="grid min-200">
                  <Field label={fee.description + " (" + (view_?.feeLines[feeIndex]?.companyName ?? "") + ") in S$"}>
                    <TextInput
                      inputMode="decimal"
                      value={fee.amountText}
                      onChange={(e) =>
                        setItem(index, (cur) => ({
                          ...cur,
                          fees: cur.fees.map((f, i) => (i === feeIndex ? { ...f, amountText: e.target.value } : f)),
                        }))
                      }
                    />
                  </Field>
                  <label className="field money-nocharge">
                    <input
                      type="checkbox"
                      checked={fee.isIncluded}
                      onChange={(e) =>
                        setItem(index, (cur) => ({
                          ...cur,
                          fees: cur.fees.map((f, i) => (i === feeIndex ? { ...f, isIncluded: e.target.checked } : f)),
                        }))
                      }
                    />{" "}
                    Included at no charge
                  </label>
                </div>
              ))}
            </section>
          );
        })}
        <div>
          <Button type="submit" variant="primary" disabled={pending || !("payload" in built)} icon="check">
            {pending ? "Saving…" : "Save draft"}
          </Button>
        </div>
        {"error" in built ? <p className="form-error full" role="alert">{built.error}</p> : null}
        {result?.ok ? <p className="foot-note">Draft saved.</p> : null}
        <FormError state={result} />
      </form>
    </Card>
  );
}
