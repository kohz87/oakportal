"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, PageHead, Stepper, UnsavedChangesGuard, type StepperStep } from "@/components/ui";
import { batchCountText } from "../_lib/batch-count-text";
import { companyLimitProblem } from "../_lib/company-limit-problem";
import { masterPayload } from "../_lib/master-payload";
import { fieldLabel } from "@/lib/labels/field-label";
import { masterFieldKeys } from "../_lib/master-field-keys";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { masterValueProblems } from "../_lib/master-value-problems";
import { missingMasterValues } from "../_lib/missing-master-values";
import { reviewRows } from "../_lib/review-rows";
import { runGenerationBatch } from "../_lib/run-generation-batch";
import { useSlowRun } from "../_lib/use-slow-run";
import { usePeopleSetup } from "../_lib/use-people-setup";
import { wizardStateFromDraft } from "../_lib/wizard-draft-state";
import { toggleId } from "../_lib/toggle-id";
import { useWizardSession } from "../_lib/use-wizard-session";
import {
  INITIAL_WIZARD_STATE,
  type RunRow,
  type WizardCompany,
  type WizardPreset,
  type WizardState,
  type WizardTemplate,
} from "../_lib/wizard-types";
import { PeopleCard } from "./PeopleCard";
import { SaveDraftButton } from "./SaveDraftButton";
import { WizardCompanyStep } from "./WizardCompanyStep";
import { WizardDraftsCard, type DraftListItem } from "./WizardDraftsCard";
import { WizardMasterStep } from "./WizardMasterStep";
import { WizardNav } from "./WizardNav";
import { WizardReviewStep } from "./WizardReviewStep";
import { WizardTemplateStep } from "./WizardTemplateStep";

export interface GenerateWizardProps {
  templates: WizardTemplate[];
  presets: WizardPreset[];
  companies: WizardCompany[];
  /** A template chosen on the templates list (?template=); it starts ticked in step 1. */
  initialTemplateId?: string;
  /** A company chosen elsewhere (?companyId=); it starts ticked in step 2. */
  initialCompanyId?: string;
  /** "userId:workspaceId", the key the batch is kept under in the browser tab. */
  sessionScope: string;
  /** The person's saved drafts, for the Saved drafts card. */
  savedDrafts?: DraftListItem[];
  /** A draft being resumed (?draft=): its saved choices and id. */
  resume?: { id: string; state: Parameters<typeof wizardStateFromDraft>[0] };
}

// The four-step batch. The wizard keeps its choices in state; the batch is only created on Generate.
export function GenerateWizard({ templates, presets, companies, initialTemplateId, initialCompanyId, sessionScope, savedDrafts = [], resume }: GenerateWizardProps) {
  const [draftId, setDraftId] = useState<string | null>(resume?.id ?? null);
  const [state, setState] = useState<WizardState>(() =>
    resume
      ? wizardStateFromDraft(resume.state, templates, companies)
      : initialTemplateId && templates.some((template) => template.id === initialTemplateId && !template.wordFileMissing && !template.wordNeeds?.length)
      ? { ...INITIAL_WIZARD_STATE, templateIds: [initialTemplateId], companyIds: initialCompanyId ? [initialCompanyId] : [] }
      : initialCompanyId
        ? { ...INITIAL_WIZARD_STATE, companyIds: [initialCompanyId] }
        : INITIAL_WIZARD_STATE,
  );
  const [rows, setRows] = useState<RunRow[] | null>(null);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const slow = useSlowRun(running, (rows ?? []).map((row) => row.status).join(","));

  // The batch is kept in this tab, so a refresh brings it back (unless the page was opened with a template, a company or a saved draft).
  useWizardSession({
    scope: sessionScope,
    restore: !resume && !initialTemplateId && !initialCompanyId,
    started: running || finished,
    state,
    draftId,
    templates,
    companies,
    onRestore: (kept, keptDraftId) => {
      setState(kept);
      setDraftId(keptDraftId);
    },
  });

  const update = (patch: Partial<WizardState>) => setState((previous) => ({ ...previous, ...patch }));
  const chosenTemplates = state.templateIds.flatMap((id) => templates.filter((template) => template.id === id));
  const chosenCompanies = state.companyIds.flatMap((id) => companies.filter((company) => company.id === id));
  const keys = masterFieldKeys(chosenTemplates);
  const merged = new Map(mergeFieldSpecs(chosenTemplates.map((template) => template.fieldSpecs)).map((spec) => [spec.key, spec]));
  const specs = keys.flatMap((key) => merged.get(key) ?? []);
  // Only Word templates ask about people.
  const people = usePeopleSetup(state, update, chosenTemplates.filter((template) => template.wordTemplate).map((template) => template.id));
  const personProblems = [...people.problems, ...people.answerProblems];
  const masterValues = masterPayload(keys, state.masterValues, specs);
  const missing = missingMasterValues(keys, masterValues).map((key) => merged.get(key)?.label ?? fieldLabel(key));
  const limitProblem = companyLimitProblem(state.companyIds.length, state.templateIds.length);
  const valueProblems = masterValueProblems(specs, state.masterValues);
  const valueProblemLines = specs.flatMap((spec) => (valueProblems[spec.key] ? [spec.label + ": " + valueProblems[spec.key]] : []));
  const drafts = rows ?? reviewRows(chosenTemplates, chosenCompanies);
  const steps: StepperStep[] = [
    { n: 1, label: "Documents" },
    { n: 2, label: "Shared setup", disabled: state.templateIds.length === 0 },
    { n: 3, label: "Configure", disabled: state.templateIds.length === 0 || state.companyIds.length === 0 || limitProblem !== null },
    { n: 4, label: "Review and generate", disabled: state.templateIds.length === 0 || state.companyIds.length === 0 || limitProblem !== null },
  ];

  async function generate() {
    setRunning(true);
    setError(null);
    const outcome = await runGenerationBatch(
      {
        templateIds: state.templateIds,
        companyIds: state.companyIds,
        masterValues,
        ...people.payload,
        draftId: draftId ?? undefined,
      },
      setRows,
    );
    setRunning(false);
    if (outcome.ok) {
      // The saved draft is removed once the batch has started.
      setDraftId(null);
      setBatchId(outcome.batchId);
      setFinished(true);
    }
    else setError(outcome.error);
  }

  const { main, nav } = (() => {
    if (state.step === 1) {
      return {
        main: (
          <WizardTemplateStep
            templates={templates}
            presets={presets}
            selectedIds={state.templateIds}
            category={state.category}
            query={state.query}
            onToggle={(id) => update({ templateIds: toggleId(state.templateIds, id) })}
            onPreset={(ids) => update({ templateIds: ids.filter((id) => templates.some((t) => t.id === id)) })}
            onCategory={(category) => update({ category })}
            onQuery={(query) => update({ query })}
          />
        ),
        nav: <WizardNav onNext={() => update({ step: 2 })} nextLabel="Next: shared setup" nextDisabled={state.templateIds.length === 0} hint="Add at least one template to continue." />,
      };
    }
    if (state.step === 2) {
      return {
        main: (
          <WizardCompanyStep
            companies={companies}
            selectedIds={state.companyIds}
            query={state.companyQuery}
            templateCount={state.templateIds.length}
            onToggle={(id) => update({ companyIds: toggleId(state.companyIds, id) })}
            onQuery={(companyQuery) => update({ companyQuery })}
          />
        ),
        nav: (
          <WizardNav
            onBack={() => update({ step: 1 })}
            onNext={() => update({ step: 3 })}
            nextLabel="Next: configure"
            nextDisabled={state.companyIds.length === 0 || limitProblem !== null}
            hint={limitProblem ?? "Pick at least one company to continue."}
          />
        ),
      };
    }
    if (state.step === 3) {
      return {
        main: (
          <>
            <WizardMasterStep
              specs={specs}
              values={state.masterValues}
              problems={valueProblems}
              onChange={(key, value) => update({ masterValues: { ...state.masterValues, [key]: value } })}
            />
            <PeopleCard
              sections={people.sections}
              chosen={people.chosen}
              answers={state.personAnswers}
              problems={people.problems.map((problem) => ({ companyId: problem.companyId, tag: problem.tag, message: problem.message }))}
              answerProblems={people.answerProblems}
              loading={people.loading}
              error={people.error}
              onToggle={people.toggle}
              onAnswer={people.answer}
            />
          </>
        ),
        nav: (
          <WizardNav
            onBack={() => update({ step: 2 })}
            onNext={() => update({ step: 4 })}
            nextLabel="Next: review"
            nextDisabled={valueProblemLines.length > 0}
            hint={"Fix this first: " + valueProblemLines.join(" ")}
          />
        ),
      };
    }
    return {
      main: (
        <WizardReviewStep
          rows={drafts}
          missing={missing}
          personProblems={[...(limitProblem ? [limitProblem] : []), ...valueProblemLines, ...personProblems.map((problem) => problem.message), ...(people.error ? [people.error] : [])]}
          checkingPeople={people.loading}
          running={running}
          slow={slow}
          finished={finished}
          batchId={batchId}
          error={error}
          onGenerate={generate}
        />
      ),
      nav: <WizardNav onBack={running && !slow ? undefined : () => update({ step: 3 })} />,
    };
  })();

  return (
    <>
      {/* While drafts are being made, leaving or reloading would cut the batch short. */}
      <UnsavedChangesGuard dirty={running} dialog={!slow} />
      <PageHead
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title="Generate documents"
        subtitle="Batch: pick documents, set them up once, check the data, then generate"
        actions={<SaveDraftButton state={state} draftId={draftId} disabled={running || finished} onSaved={setDraftId} />}
      />
      {finished ? null : <WizardDraftsCard drafts={savedDrafts} activeId={draftId} />}
      <Stepper steps={steps} current={state.step} onStep={(step) => update({ step })} />
      <div className="row">
        <section className="grow" aria-label="Batch steps">
          {main}
        </section>
        <aside className="side-col gen-side" aria-label="This batch">
          {/* Back and Next come first so they stay where they are while the list under them grows. */}
          {nav}
          <Card title="This batch" subtitle={batchCountText(chosenTemplates.length, chosenCompanies.length)}>
            {chosenTemplates.length === 0 ? (
              <div className="empty">Pick templates from the catalogue</div>
            ) : (
              <div className="list">
                {chosenTemplates.map((template) => (
                  <div key={template.id} className="li">
                    <span className="a">
                      <b>{template.name}</b>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
