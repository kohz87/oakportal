"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFocusHeadingAfterBack } from "@/components/ui/use-focus-heading-after-back";
import { Card, PageHead, Stepper, UnsavedChangesGuard, useToast, type StepperStep } from "@/components/ui";
import { generatedBatchHref } from "@/lib/links/generated-batch-href";
import { asksAboutPeople } from "../_lib/asks-about-people";
import { batchCountText } from "../_lib/batch-count-text";
import { companyLimitProblem } from "../_lib/company-limit-problem";
import { masterPayload } from "../_lib/master-payload";
import { fieldLabel } from "@/lib/labels/field-label";
import { masterFieldKeys } from "../_lib/master-field-keys";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { masterValueProblems } from "../_lib/master-value-problems";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { missingMasterValues } from "../_lib/missing-master-values";
import { recordLists } from "../_lib/record-lists";
import { setRecordChange } from "../_lib/set-record-change";
import { reviewRows } from "../_lib/review-rows";
import { runGenerationBatch } from "../_lib/run-generation-batch";
import { useBatchDraft } from "../_lib/use-batch-draft";
import { useSlowRun } from "../_lib/use-slow-run";
import { usePeopleSetup } from "../_lib/use-people-setup";
import { wizardStateFromDraft } from "../_lib/wizard-draft-state";
import { toggleCompany } from "../_lib/toggle-company";
import { toggleId } from "../_lib/toggle-id";
import { useCompanyAnswers } from "../_lib/use-company-answers";
import { useSectionPlan } from "../_lib/use-section-plan";
import { useWizardSession } from "../_lib/use-wizard-session";
import {
  INITIAL_WIZARD_STATE,
  type RunRow,
  type WizardCompany,
  type WizardPreset,
  type WizardState,
  type WizardTemplate,
} from "../_lib/wizard-types";
import { CompanyAnswersCard } from "./CompanyAnswersCard";
import { DiscardBatchDraftButton } from "./DiscardBatchDraftButton";
import { CompanySummaryCard } from "./CompanySummaryCard";
import { PeopleCard } from "./PeopleCard";
import { RecordCard } from "./RecordCard";
import { ReviewRecordCard } from "./ReviewRecordCard";
import { ReviewSectionsCard } from "./ReviewSectionsCard";
import { SectionsCard } from "./SectionsCard";
import { WizardCompanyStep } from "./WizardCompanyStep";
import { WizardDraftsCard, type DraftListItem } from "./WizardDraftsCard";
import { WizardMasterStep } from "./WizardMasterStep";
import { WizardNav, type WizardNavProps } from "./WizardNav";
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
  /** True when the person has an older draft than the ones listed. */
  hasOlderDrafts?: boolean;
  /** A draft being resumed (?draft=): its saved choices and id. */
  resume?: { id: string; state: Parameters<typeof wizardStateFromDraft>[0] };
}

// The four-step batch. The wizard keeps its choices in state; the batch is only created on Generate.
export function GenerateWizard({ templates, presets, companies, initialTemplateId, initialCompanyId, sessionScope, savedDrafts = [], hasOlderDrafts, resume }: GenerateWizardProps) {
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
  const router = useRouter();
  const { toast } = useToast();
  // A draft opened with Resume counts as saved as it stood when the page opened.
  const [resumedState] = useState(() => (resume ? state : null));
  const draft = useBatchDraft({ state, draftId, resumed: resumedState, onSaved: setDraftId, onGone: () => setDraftId(null) });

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
  const allKeys = masterFieldKeys(chosenTemplates);
  const merged = new Map(mergeFieldSpecs(chosenTemplates.map((template) => template.fieldSpecs)).map((spec) => [spec.key, spec]));
  // A person or a fee is asked company by company; everything else once for the batch.
  const { shared, questions } = splitCompanyQuestions(allKeys.flatMap((key) => merged.get(key) ?? []));
  const templateVersions = Object.fromEntries(chosenTemplates.flatMap(({ id, version }) => (version === undefined ? [] : [[id, version]])));
  // Read again reads all that comes from the records: their values, the rules' decisions, and the people and fees.
  const [again, setAgain] = useState(0);
  const company = useCompanyAnswers(state, update, questions, templateVersions, draft.absorb, again);
  // Only what the sections that are on need is asked, checked and sent.
  const sections = useSectionPlan({ state, templates: chosenTemplates, companies: chosenCompanies, specs: shared, questions, company, again });
  const people = usePeopleSetup(state, update, chosenTemplates.filter(asksAboutPeople).map((template) => template.id), sections.plan, draft.absorb, again);
  const lists = recordLists(people.sections, people.chosen);
  const { specs, printed } = sections.asks;
  const keys = specs.map((spec) => spec.key);
  const companyAsks = chosenCompanies.some(({ id }) => sections.asks.ofCompany(id).questions.length > 0);
  const companyError = companyAsks ? company.error : null;
  const labelOf = (key: string) => merged.get(key)?.label ?? ruleFieldLabel(key);
  const personProblems = [...people.problems, ...people.answerProblems];
  const masterValues = masterPayload(keys, state.masterValues);
  const missing = [...missingMasterValues(keys.filter((key) => printed.has(key)), masterValues).map((key) => merged.get(key)?.label ?? fieldLabel(key)), ...sections.answers.missing, ...sections.details.missing.flatMap(({ company: name, labels }) => labels.map((label) => label + " (" + name + ")"))];
  const limitProblem = companyLimitProblem(state.companyIds.length, state.templateIds.length);
  const valueProblems = masterValueProblems(specs, state.masterValues);
  const valueProblemLines = specs.flatMap((spec) => (valueProblems[spec.key] ? [spec.label + ": " + valueProblems[spec.key]] : [])).concat(sections.answers.problems.map((problem) => problem.label + ": " + problem.message));
  const drafts = rows ?? reviewRows(chosenTemplates, chosenCompanies);
  const reviewProblems = [...(limitProblem ? [limitProblem] : []), ...valueProblemLines, ...personProblems.map((problem) => problem.message), ...(people.error ? [people.error] : []), ...(companyError ? [companyError] : []), ...(sections.error ? [sections.error] : [])];
  const steps: StepperStep[] = [
    { n: 1, label: "Documents" },
    { n: 2, label: "Shared setup", disabled: state.templateIds.length === 0 },
    { n: 3, label: "Configure", disabled: state.templateIds.length === 0 || state.companyIds.length === 0 || limitProblem !== null },
    { n: 4, label: "Review and generate", disabled: state.templateIds.length === 0 || state.companyIds.length === 0 || limitProblem !== null },
  ];

  // A draft opened with Resume is saved again on every step change, so it stays up to date. A new batch is only saved by Save & Exit.
  function goTo(step: WizardState["step"]) {
    if (step === state.step) return;
    update({ step });
    if (resume && draftId === resume.id && !running && !finished) void draft.save({ ...state, step });
  }

  const { areaRef, wentBack } = useFocusHeadingAfterBack(state.step, false);
  const back = (step: WizardState["step"]) => () => {
    wentBack();
    goTo(step);
  };

  async function saveAndExit() {
    if (!(await draft.save())) return;
    toast("Draft saved. Find it under Saved drafts on Generate documents.");
    router.push("/documents/generated");
  }

  function discarded() {
    setDraftId(null);
    setState(INITIAL_WIZARD_STATE);
    toast("Draft discarded");
    router.replace("/documents/generate", { scroll: false });
    router.refresh();
  }

  async function generate() {
    setRunning(true);
    setError(null);
    const outcome = await runGenerationBatch(
      {
        templateIds: state.templateIds,
        companyIds: state.companyIds,
        masterValues,
        companyAnswers: sections.answers.payload,
        sections: sections.ticks,
        templateVersions,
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

  const { main, nav }: { main: ReactNode; nav: Pick<WizardNavProps, "onBack" | "reason" | "primary"> } = (() => {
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
        nav: {
          reason: state.templateIds.length === 0 ? "Add at least one template to continue." : null,
          primary: { label: "Next: shared setup", shortLabel: "Next", onClick: () => goTo(2) },
        },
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
            onToggle={(id) => update(toggleCompany(state, id))}
            onQuery={(companyQuery) => update({ companyQuery })}
          />
        ),
        nav: {
          onBack: back(1),
          reason: state.companyIds.length === 0 || limitProblem !== null ? (limitProblem ?? "Pick at least one company to continue.") : null,
          primary: { label: "Next: configure", shortLabel: "Next", onClick: () => goTo(3) },
        },
      };
    }
    if (state.step === 3) {
      return {
        main: (
          <div className="gen-main">
            <RecordCard
              companies={chosenCompanies}
              details={sections.details.of}
              answers={state.companyAnswers}
              changes={sections.details.changes}
              lists={lists}
              asksOf={sections.asks.ofCompany}
              loading={sections.details.loading}
              error={sections.details.error}
              onChange={(companyId, key, text) => update({ companyAnswers: setRecordChange(state.companyAnswers, { companyId, key }, text) })}
              onUseList={people.pickRecord}
              onReadAgain={() => setAgain((count) => count + 1)}
            />
            {chosenTemplates.map((template) => (
              <SectionsCard
                key={template.id}
                template={template}
                companies={chosenCompanies}
                plan={sections.plan}
                ticks={sections.ticks}
                loading={sections.loading}
                error={sections.error}
                labelOf={labelOf}
                onChange={(sectionTicks) => update({ sectionTicks })}
              />
            ))}
            {specs.length > 0 || sections.asks.notAsked.length > 0 || questions.length === 0 ? (
              <WizardMasterStep
                specs={specs}
                values={state.masterValues}
                problems={valueProblems}
                hints={sections.asks.hints}
                notAsked={sections.asks.notAsked}
                onChange={(key, value) => update({ masterValues: { ...state.masterValues, [key]: value } })}
              />
            ) : null}
            <CompanyAnswersCard
              questionsOf={(companyId) => sections.asks.ofCompany(companyId).questions}
              asked={companyAsks}
              sources={company.sources}
              answers={state.companyAnswers}
              contacts={state.pickedContacts}
              problems={sections.answers.problems}
              details={sections.details.of}
              loading={company.loading}
              error={company.error}
              onAnswer={company.answer}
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
          </div>
        ),
        nav: {
          onBack: back(2),
          reason: valueProblemLines.length > 0 ? "Fix this first: " + valueProblemLines.join(" ") : null,
          primary: { label: "Next: review", shortLabel: "Next", onClick: () => goTo(4) },
        },
      };
    }
    const count = drafts.length + (drafts.length === 1 ? " draft" : " drafts");
    let reason: string | null = null;
    if (!running && !finished) {
      if (people.loading || (companyAsks && company.loading)) reason = "Checking the people details…";
      else if (sections.loading) reason = "Checking which sections each company needs…";
      else if (reviewProblems.length > 0) reason = "Fix the problems above before generating.";
      // A change is sent only for a field the documents print, which the record tells.
      else if (sections.details.loading && Object.keys(sections.details.changes).length > 0) reason = "Reading the companies' records…";
      else if (drafts.length === 0) reason = "Add a template and a company first.";
    }
    return {
      main: (
        <div className="gen-main">
          <WizardReviewStep
            rows={drafts}
            missing={missing}
            personProblems={reviewProblems}
            running={running}
            slow={slow}
            finished={finished}
            error={error}
          />
          {running || finished ? null : <ReviewRecordCard companies={chosenCompanies} details={sections.details.of} changes={sections.details.changes} loading={sections.details.loading} lists={lists} />}
          {running || finished ? null : <ReviewSectionsCard plan={sections.plan} companies={chosenCompanies} />}
        </div>
      ),
      nav: {
        onBack: running && !slow ? undefined : back(3),
        reason,
        primary: finished
          ? { label: "Open generated documents", shortLabel: "Open", href: batchId ? generatedBatchHref(batchId) : "/documents/generated" }
          : running
            ? { label: "Generating…", shortLabel: "Generating…", disabled: true }
            : { label: "Generate " + count, shortLabel: "Generate", onClick: generate, disabled: draft.saving },
      },
    };
  })();

  return (
    <>
      {/* While drafts are being made, leaving or reloading would cut the batch short. */}
      <UnsavedChangesGuard dirty={running} dialog={!slow} />
      <PageHead
        // From step 2 on the bar at the foot has its own Back: one Back only.
        back={state.step === 1 ? "/documents/generated" : undefined}
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title="Generate documents"
        subtitle="Batch: pick documents, set them up once, check the data, then generate"
      />
      {finished ? null : <WizardDraftsCard
        drafts={savedDrafts}
        hasOlder={hasOlderDrafts}
        activeId={draftId}
        onDeleted={(id) => {
          if (id === draftId) setDraftId(null);
        }}
      />}
      <div className="steps-line">
        <Stepper steps={steps} current={state.step} onStep={(step) => goTo(step as WizardState["step"])} />
      </div>
      <div className="row">
        <section className="grow" aria-label="Batch steps" ref={areaRef}>
          {main}
        </section>
        <aside className="side-col gen-side" aria-label="This batch">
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
          {state.step === 2 ? <CompanySummaryCard companies={chosenCompanies} /> : null}
        </aside>
      </div>
      <WizardNav
        {...nav}
        note={finished ? null : draft.note}
        noteFailed={draft.failed}
        discard={draftId && !finished ? <DiscardBatchDraftButton draftId={draftId} disabled={running || draft.saving} onDiscarded={discarded} /> : null}
        saveExit={
          finished
            ? undefined
            : {
                onClick: saveAndExit,
                disabled: running || draft.saving || state.templateIds.length === 0,
                title: state.templateIds.length === 0 ? "Add a template first, then save the draft." : undefined,
              }
        }
      />
    </>
  );
}
