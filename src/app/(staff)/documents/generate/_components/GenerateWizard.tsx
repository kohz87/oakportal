"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead, Stepper, UnsavedChangesGuard, useToast, type StepperStep } from "@/components/ui";
import { useFocusHeadingAfterBack } from "@/components/ui/use-focus-heading-after-back";
import { countNoun } from "@/lib/labels/count-noun";
import { generatedBatchHref } from "@/lib/links/generated-batch-href";
import { generatedDocumentHref } from "@/lib/links/generated-document-href";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { batchCountText } from "../_lib/batch-count-text";
import { chooseTemplates } from "../_lib/choose-templates";
import { companyLimitProblem } from "../_lib/company-limit-problem";
import type { DocumentAt } from "../_lib/document-at";
import { lostWith } from "../_lib/lost-with";
import { masterFieldKeys } from "../_lib/master-field-keys";
import { setupBlockers } from "../_lib/setup-blockers";
import { toggleCompany } from "../_lib/toggle-company";
import { toggleId } from "../_lib/toggle-id";
import { useBatchDraft } from "../_lib/use-batch-draft";
import { useCreateBatch } from "../_lib/use-create-batch";
import { useLatest } from "../_lib/use-latest";
import { useSetupDocuments } from "../_lib/use-setup-documents";
import { useSlowRun } from "../_lib/use-slow-run";
import { useWizardSession } from "../_lib/use-wizard-session";
import { wizardStateFromDraft } from "../_lib/wizard-draft-state";
import { INITIAL_WIZARD_STATE, type WizardCompany, type WizardPreset, type WizardState, type WizardTemplate } from "../_lib/wizard-types";
import { BatchResultCard } from "./BatchResultCard";
import { CompanySummaryCard } from "./CompanySummaryCard";
import { DiscardBatchDraftButton } from "./DiscardBatchDraftButton";
import { FillStep } from "./FillStep";
import { RemoveWordingDialog } from "./RemoveWordingDialog";
import { WizardCompanyStep } from "./WizardCompanyStep";
import { WizardDraftsCard, type DraftListItem } from "./WizardDraftsCard";
import { WizardNav, type WizardNavProps } from "./WizardNav";
import { WizardTemplateStep } from "./WizardTemplateStep";

export interface GenerateWizardProps {
  templates: WizardTemplate[];
  presets: WizardPreset[];
  companies: WizardCompany[];
  /** A template chosen on the templates list (?template=); it starts ticked. */
  initialTemplateId?: string;
  /** A company chosen elsewhere (?companyId=); it starts ticked. */
  initialCompanyId?: string;
  /** "userId:workspaceId", the key the batch is kept under in the browser tab. */
  sessionScope: string;
  userId?: string | null;
  /** The person's saved drafts, for the Saved drafts card. */
  savedDrafts?: DraftListItem[];
  /** True when the person has an older draft than the ones listed. */
  hasOlderDrafts?: boolean;
  /** A draft being resumed (?draft=): its saved choices and id. */
  resume?: { id: string; state: Parameters<typeof wizardStateFromDraft>[0] };
}

// The batch in two steps: choose the documents and the companies, then fill in and edit every document as it will be. Nothing is made before Create.
export function GenerateWizard({ templates, presets, companies, initialTemplateId, initialCompanyId, sessionScope, userId = null, savedDrafts = [], hasOlderDrafts, resume }: GenerateWizardProps) {
  const [draftId, setDraftId] = useState<string | null>(resume?.id ?? null);
  const { value: state, latest, change } = useLatest<WizardState>(() => {
    if (resume) return wizardStateFromDraft(resume.state, templates, companies);
    const ready = templates.some((template) => template.id === initialTemplateId && !template.wordFileMissing && !template.wordNeeds?.length);
    return { ...INITIAL_WIZARD_STATE, templateIds: ready ? [initialTemplateId!] : [], companyIds: initialCompanyId ? [initialCompanyId] : [] };
  });
  const [wanted, setWanted] = useState<DocumentAt | null>(null);
  const [removing, setRemoving] = useState<{ names: string[]; go: () => void } | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  // A draft opened with Resume counts as saved as it stood when the page opened.
  const [resumedState] = useState(() => (resume ? state : null));
  const draft = useBatchDraft({ state, draftId, resumed: resumedState, onSaved: setDraftId, onGone: () => setDraftId(null) });

  const update = (patch: Partial<WizardState>) => void change((now) => ({ ...now, ...patch }));
  const chosenTemplates = state.templateIds.flatMap((id) => templates.filter((template) => template.id === id));
  const chosenCompanies = state.companyIds.flatMap((id) => companies.filter((company) => company.id === id));
  const templateName = (id: string) => templates.find((template) => template.id === id)?.name ?? "This document";
  const companyName = (id: string) => companies.find((company) => company.id === id)?.name ?? "This company";
  // A person or a fee is asked company by company; everything else once for the batch.
  const specs = new Map(mergeFieldSpecs(chosenTemplates.map((template) => template.fieldSpecs)).map((spec) => [spec.key, spec]));
  const { shared } = splitCompanyQuestions(masterFieldKeys(chosenTemplates).flatMap((key) => specs.get(key) ?? []));
  const count = state.templateIds.length * state.companyIds.length;
  const limitProblem = companyLimitProblem(state.companyIds.length, state.templateIds.length);
  const ready = count > 0 && limitProblem === null;
  const at: DocumentAt | null = ready
    ? { companyId: state.companyIds.find((id) => id === wanted?.companyId) ?? state.companyIds[0]!, templateId: state.templateIds.find((id) => id === wanted?.templateId) ?? state.templateIds[0]! }
    : null;

  const [started, setStarted] = useState(false);
  const documents = useSetupDocuments({ state, latest, change, keys: shared.map((spec) => spec.key), companyId: state.step === 2 && !started ? (at?.companyId ?? null) : null, onSettled: draft.absorb });
  const batch = useCreateBatch({
    latest,
    documents,
    at,
    draftId,
    templateName,
    companyName,
    questionLabel: (templateId, key) => templates.find((template) => template.id === templateId)?.fieldSpecs.find((spec) => spec.key === key)?.label ?? ruleFieldLabel(key),
    onShow: setWanted,
    onStarted: () => {
      // The saved draft is removed once the batch has started.
      setDraftId(null);
      setStarted(true);
    },
  });
  const running = batch.phase === "running";
  const finished = batch.phase === "finished";
  const busy = batch.phase === "checking" || running;
  const slow = useSlowRun(running, (batch.rows ?? []).map((row) => row.status).join(","));

  // The batch is kept in this tab, so a refresh brings it back (unless the page was opened with a template, a company or a saved draft).
  const wouldLose = useWizardSession({
    scope: sessionScope,
    restore: !resume && !initialTemplateId && !initialCompanyId,
    resumeId: resume?.id,
    isUnsaved: draft.isUnsaved,
    started: running || finished,
    state,
    newest: documents.keepWording,
    draftId,
    templates,
    companies,
    onRestore: (kept, keptDraftId) => {
      change(() => kept);
      setDraftId(keptDraftId);
    },
  });
  // A draft that failed can still be tried again with the words written in it, which are nowhere else.
  const unmade = finished && (batch.rows ?? []).some((row) => row.status !== "GENERATED" && state.wording[row.companyId]?.[row.templateId] !== undefined);

  // A draft opened with Resume is saved again on every step change, so it stays up to date. A new batch is only saved by Save & Exit.
  function goTo(step: WizardState["step"]) {
    if (step === latest().step) return;
    documents.keepWording();
    const next = change((now) => ({ ...now, step }));
    window.scrollTo({ top: 0 });
    if (resume && draftId === resume.id) void draft.save(next);
  }
  const { areaRef, wentBack } = useFocusHeadingAfterBack(state.step, false);
  const back = () => {
    wentBack();
    goTo(1);
  };

  async function saveAndExit() {
    if (!(await draft.save(documents.keepWording()))) return;
    toast("Draft saved. Find it under Saved drafts on Generate documents.");
    router.push("/documents/generated");
  }

  function discarded() {
    setDraftId(null);
    documents.forget(() => true);
    change(() => INITIAL_WIZARD_STATE);
    toast("Draft discarded");
    router.replace("/documents/generate", { scroll: false });
    router.refresh();
  }

  // Takes documents out of the batch, or puts others in. What somebody wrote in one that goes is asked about first.
  function choose(next: (now: WizardState) => WizardState) {
    const now = documents.keepWording();
    const after = next(now);
    const goes = (one: DocumentAt) => !after.templateIds.includes(one.templateId) || !after.companyIds.includes(one.companyId);
    const go = () => {
      documents.forget(goes);
      change(next);
    };
    const names = lostWith(now, goes, (one) => templateName(one.templateId) + " for " + companyName(one.companyId));
    if (names.length > 0) setRemoving({ names, go });
    else go();
  }

  const steps: StepperStep[] = [
    { n: 1, label: "Company and documents", disabled: busy || finished, disabledReason: "The drafts are made" },
    { n: 2, label: "Fill in and edit", disabled: !ready },
  ];

  const { main, nav }: { main: ReactNode; nav: Pick<WizardNavProps, "onBack" | "reason" | "info" | "primary"> } = (() => {
    if (batch.rows) {
      const [only] = batch.rows;
      const one = batch.rows.length === 1 && only?.status === "GENERATED" ? only : null;
      return {
        main: <BatchResultCard rows={batch.rows} slow={slow} finished={finished} onRetry={(row) => void batch.retry(row)} />,
        nav: {
          reason: null,
          primary: !finished
            ? { label: "Creating…", shortLabel: "Creating…", disabled: true }
            : one
              ? { label: "Open the draft", shortLabel: "Open", href: generatedDocumentHref(one.documentId) }
              : { label: "Open generated documents", shortLabel: "Open", href: batch.batchId ? generatedBatchHref(batch.batchId) : "/documents/generated" },
        },
      };
    }
    if (state.step === 1 || !at) {
      return {
        main: (
          <div className="gen-one">
            <WizardTemplateStep
              templates={templates}
              presets={presets}
              selectedIds={state.templateIds}
              category={state.category}
              query={state.query}
              onToggle={(id) => choose((now) => chooseTemplates(now, toggleId(now.templateIds, id)))}
              onPreset={(ids) => choose((now) => chooseTemplates(now, ids.filter((id) => templates.some((template) => template.id === id))))}
              onCategory={(category) => update({ category })}
              onQuery={(query) => update({ query })}
            />
            <div className="gen-main">
              <WizardCompanyStep
                companies={companies}
                selectedIds={state.companyIds}
                query={state.companyQuery}
                templateCount={state.templateIds.length}
                onToggle={(id) => choose((now) => toggleCompany(now, id))}
                onQuery={(companyQuery) => update({ companyQuery })}
              />
              <CompanySummaryCard companies={chosenCompanies} />
            </div>
          </div>
        ),
        nav: {
          reason: state.templateIds.length === 0 ? "Add at least one template to continue." : state.companyIds.length === 0 ? "Pick at least one company to continue." : limitProblem,
          info: batchCountText(chosenTemplates.length, chosenCompanies.length),
          primary: { label: "Next: fill in and edit", shortLabel: "Next", onClick: () => goTo(2) },
        },
      };
    }
    const blockers = setupBlockers(state, documents.companies, companyName);
    return {
      main: <FillStep at={at} onAt={setWanted} state={state} latest={latest} change={change} documents={documents} templateName={templateName} companyName={companyName} userId={userId} busy={busy} />,
      nav: {
        onBack: busy ? undefined : back,
        reason: blockers.length > 0 ? "Fix this first: " + blockers[0] + (blockers.length > 1 ? " And " + (blockers.length - 1) + " more." : "") : null,
        info: busy ? "Checking everything once more…" : "Nothing is saved as a document before you create it.",
        primary: { label: busy ? "Creating…" : count === 1 ? "Create draft" : "Create " + countNoun(count, "draft"), shortLabel: "Create", onClick: () => void batch.create(), disabled: busy || draft.saving },
      },
    };
  })();

  return (
    <>
      {/* While drafts are being made, leaving or reloading would cut the batch short. */}
      <UnsavedChangesGuard dirty={busy || wouldLose || unmade} dialog={!slow} />
      <PageHead
        // From step 2 on the bar at the foot has its own Back: one Back only.
        back={state.step === 1 ? "/documents/generated" : undefined}
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title="Generate documents"
        subtitle={state.step === 1 ? "Choose the documents and who they are for" : "Fill in the documents as they will be, and change any wording"}
      />
      {state.step === 1 && !batch.rows ? (
        <WizardDraftsCard
          drafts={savedDrafts}
          hasOlder={hasOlderDrafts}
          activeId={draftId}
          onDeleted={(id) => {
            if (id === draftId) setDraftId(null);
          }}
        />
      ) : null}
      <div className="steps-line">
        <Stepper steps={steps} current={state.step} onStep={(step) => goTo(step as WizardState["step"])} />
      </div>
      <section aria-label="Batch steps" ref={areaRef}>
        {main}
      </section>
      {batch.error ? (
        <p role="alert" className="form-error full">
          {batch.error}
        </p>
      ) : null}
      <RemoveWordingDialog
        names={removing?.names ?? []}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          removing?.go();
          setRemoving(null);
        }}
      />
      <WizardNav
        {...nav}
        note={finished ? null : draft.note}
        noteFailed={draft.failed}
        discard={draftId && !finished ? <DiscardBatchDraftButton draftId={draftId} disabled={busy || draft.saving} onDiscarded={discarded} /> : null}
        saveExit={
          finished
            ? undefined
            : {
                onClick: saveAndExit,
                disabled: busy || draft.saving || state.templateIds.length === 0,
                title: state.templateIds.length === 0 ? "Add a template first, then save the draft." : undefined,
              }
        }
      />
    </>
  );
}
