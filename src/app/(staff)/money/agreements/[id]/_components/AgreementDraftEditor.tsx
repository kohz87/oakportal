"use client";

import { useState } from "react";
import { Button, Card, DateInput, Field, TextInput, TogglePill } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { AgreementPeopleGroup } from "@/app/(staff)/companies/[id]/_components/AgreementPeopleGroup";
import { buildDraftPayload, type DraftState } from "@/app/(staff)/money/agreements/_lib/build-draft-payload";
import { gonePeopleText } from "@/lib/templates/agreement/gone-people-text";
import type { ReplaceChoices } from "@/server/agreements/load-replace-choices";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import { draftStateFromView } from "../_lib/draft-state-from-view";
import { updateAgreementDraftAction } from "../actions/update-agreement-draft-action";

// Edits a draft: dates and term, each service's start date and field values, and each fee's amount. The whole state
// is posted as JSON; the server checks it again. choices: whom to choose from, there only while somebody it names is gone (load-replace-choices.ts).
export function AgreementDraftEditor({ view, choices }: { view: AgreementView; choices: ReplaceChoices | null }) {
  const [draft, setDraft] = useState<DraftState>(() => draftStateFromView(view));
  const { state: result, pending, blocked, formProps } = useKeptForm<ActionState>(updateAgreementDraftAction, null);
  const errors = result && !result.ok ? result.fieldErrors : {};
  const built = buildDraftPayload(view, draft);
  const labels = new Map(view.items.flatMap((item) => item.requiredFields.map((field) => [field.key, field.label ?? field.key] as const)));

  const setItem = (index: number, change: (item: DraftState["items"][number]) => DraftState["items"][number]) =>
    setDraft((current) => ({ ...current, items: current.items.map((item, i) => (i === index ? change(item) : item)) }));

  return (
    <Card title="Edit draft" subtitle="Save after each change; the letter and signing use the saved draft">
      <form {...formProps} className="money-form">
        <input type="hidden" name="agreementId" value={view.id} />
        <input type="hidden" name="payload" value={"payload" in built ? JSON.stringify(built.payload) : ""} />
        <div className="grid min-200">
          <Field label="Agreement date">
            <DateInput value={draft.agreementDate} onChange={(e) => setDraft({ ...draft, agreementDate: e.target.value })} />
          </Field>
          <Field label="Effective date (blank: on signing)">
            <DateInput value={draft.effectiveDate} onChange={(e) => setDraft({ ...draft, effectiveDate: e.target.value })} />
          </Field>
          <Field label="Term in months">
            <TextInput type="number" min={1} max={120} value={draft.termMonths} onChange={(e) => setDraft({ ...draft, termMonths: e.target.value })} />
          </Field>
        </div>
        {choices ? (
          <>
            <p className="foot-note" role="status">{gonePeopleText(choices.gone)} Untick them, and choose who takes their place.</p>
            <div className="grid min-340" key={choices.gone.map(({ id }) => id).join()}>
              <input type="hidden" name="peopleChosen" value="yes" />
              <AgreementPeopleGroup name="representativeOfficerIds" legend="Authorised representatives" officers={choices.representatives} canPickContacts={choices.canPickContacts} errors={errors.representativeOfficerIds} />
              <AgreementPeopleGroup name="signerOfficerIds" legend="Signers" officers={choices.signers} canPickContacts={choices.canPickContacts} errors={errors.signerOfficerIds} />
            </div>
          </>
        ) : null}
        {draft.items.map((item, index) => {
          const view_ = view.items[index];
          return (
            <section key={item.id} className="card money-flat">
              <h3>{view_?.variantName ?? "Service"}</h3>
              <div className="grid min-200">
                <Field label="Starts">
                  <DateInput value={item.startDate} onChange={(e) => setItem(index, (cur) => ({ ...cur, startDate: e.target.value }))} />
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
                  <Field label={fee.description + " (" + (view_?.feeLines[feeIndex]?.companyName ?? "") + ") in " + fee.currency}>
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
                  <TogglePill
                    className="money-nocharge"
                    label="Included at no charge"
                    checked={fee.isIncluded}
                    onChange={(isIncluded) =>
                      setItem(index, (cur) => ({
                        ...cur,
                        fees: cur.fees.map((f, i) => (i === feeIndex ? { ...f, isIncluded } : f)),
                      }))
                    }
                  />
                </div>
              ))}
            </section>
          );
        })}
        <div>
          <Button type="submit" variant="primary" disabled={blocked || !("payload" in built)} icon="check">
            {pending ? "Saving…" : "Save draft"}
          </Button>
        </div>
        {"error" in built ? <p className="form-error full" role="alert">{built.error}</p> : null}
        {result?.ok ? <p className="foot-note">Draft saved.</p> : null}
        <FormError state={result} shownKeys={choices ? ["representativeOfficerIds", "signerOfficerIds"] : []} />
      </form>
    </Card>
  );
}
