"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHead, Stepper, UnsavedChangesGuard, useToast, type StepperStep } from "@/components/ui";
import { useFocusHeadingAfterBack } from "@/components/ui/use-focus-heading-after-back";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { goneTemplatesText, type GoneTemplate } from "@/lib/templates/gone/gone-templates-text";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { batchCountText } from "../_lib/batch-count-text";
import { beforeGenerateText } from "../_lib/before-generate-text";
import { chooseTemplates } from "../_lib/choose-templates";
import { companyLimitProblem } from "../_lib/company-limit-problem";
import type { DocumentAt } from "../_lib/document-at";
import { documentBlanks } from "../_lib/document-blanks";
import { envelopeHref } from "../_lib/envelope-href";
import { lostWith } from "../_lib/lost-with";
import { masterFieldKeys } from "../_lib/master-field-keys";
import { newSendKey } from "../_lib/new-send-key";
import { openingState } from "../_lib/opening-state";
import { setupBlockers } from "../_lib/setup-blockers";
import { toggleCompany } from "../_lib/toggle-company";
import { toggleId } from "../_lib/toggle-id";
import { useBatchDraft } from "../_lib/use-batch-draft";
import { useBatchEnvelopes } from "../_lib/use-batch-envelopes";
import { useCreateBatch } from "../_lib/use-create-batch";
import { useLatest } from "../_lib/use-latest";
import { useSetupDocuments } from "../_lib/use-setup-documents";
import { useSlowRun } from "../_lib/use-slow-run";
import { useWizardSession } from "../_lib/use-wizard-session";
import { wizardStateFromDraft } from "../_lib/wizard-draft-state";
import type { WizardCompany, WizardPreset, WizardState, WizardTemplate } from "../_lib/wizard-types";
import { BatchResultCard } from "./BatchResultCard";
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
  /** The company of the top bar; it starts picked too, but can be another batch's. */
  barCompanyId?: string;
  /** This person may make envelopes, so the documents can go on to e-signing once they are made. */
  canSend?: boolean;
  /** An AI connector places the boxes of a document without signature blocks. */
  aiOn?: boolean;
  /** The person's saved drafts, for the Saved drafts card. */
  savedDrafts?: DraftListItem[];
  /** True when the person has an older draft than the ones listed. */
  hasOlderDrafts?: boolean;
  /** A draft being resumed (?draft=): its saved choices and id. */
  resume?: { id: string; state: Parameters<typeof wizardStateFromDraft>[0]; gone?: GoneTemplate[] };
}

// The batch in steps: choose the documents, choose the companies, and fill in and edit every document as it will be. Generate makes them, and then their envelopes can be made in
// e-signing. Nothing is made before that.
export function GenerateWizard({ templates, presets, companies, initialTemplateId, initialCompanyId, barCompanyId, sessionScope, userId = null, canSend = false, aiOn = false, savedDrafts = [], hasOlderDrafts, resume }: GenerateWizardProps) {
  const [draftId, setDraftId] = useState<string | null>(resume?.id ?? null);
  const [opened] = useState(() => openingState({ templateId: initialTemplateId, companyId: initialCompanyId, barCompanyId }, templates));
  const { value: state, latest, change } = useLatest<WizardState>(() => (resume ? { sendKey: "draft-" + resume.id, ...wizardStateFromDraft(resume.state, templates, companies) } : opened));
  const [wanted, setWanted] = useState<DocumentAt | null>(null);
  const [removing, setRemoving] = useState<{ names: string[]; go: () => void } | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  // A draft opened with Resume counts as saved as it stood when the page opened.
  const [resumedState] = useState(() => (resume ? state : null));
  const draft = useBatchDraft({ state, draftId, resumed: resumedState, onSaved: setDraftId, onGone: () => setDraftId(null) });

  const update = (patch: Partial<WizardState>) => void change((now) => ({ ...now, ...patch }));
  const chosenTemplates = state.templateIds.flatMap((id) => templates.filter((template) => template.id === id));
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
  const documents = useSetupDocuments({ state, latest, change, keys: shared.map((spec) => spec.key), companyId: state.step === 3 && !started ? (at?.companyId ?? null) : null, onSettled: draft.absorb });
  const batch = useCreateBatch({
    latest,
    documents,
    at,
    draftId,
    canSend,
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
  const envelopes = useBatchEnvelopes(batch);
  const busy = batch.phase === "checking" || running || envelopes.busy;
  const slow = useSlowRun(running, (batch.rows ?? []).map((row) => row.status).join(","));

  // The batch is kept in this tab, so a refresh brings it back (unless the page was opened with a template, a company or a saved draft).
  const wouldLose = useWizardSession({
    scope: sessionScope,
    restore: !resume && !initialTemplateId && !initialCompanyId,
    resumeId: resume?.id,
    isUnsaved: draft.isUnsaved,
    started: running || finished,
    state,
    blank: opened,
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
    // The batch gets its name before anybody can copy the page at the last step. A saved draft from before this has the draft's.
    const next = change((now) => ({ ...now, step, ...(step !== 3 || now.sendKey ? {} : { sendKey: draftId ? "draft-" + draftId : newSendKey() }) }));
    window.scrollTo({ top: 0 });
    if (resume && draftId === resume.id) void draft.save(next);
  }
  const { areaRef, wentBack, wentNext } = useFocusHeadingAfterBack(state.step, false);
  const back = () => {
    wentBack();
    goTo(state.step === 3 ? 2 : 1);
  };
  const next = () => {
    wentNext();
    goTo(state.step === 1 ? 2 : 3);
  };
  // The envelope of a batch with one company opens at once; of several there is a list.
  const makeEnvelopes: typeof envelopes.make = async (ids, how) => {
    const done = await envelopes.make(ids, how);
    const only = state.companyIds.length === 1 ? done?.[state.companyIds[0]!] : null;
    if (only?.status === "ready" && only.envelopeId && !only.message) router.push(envelopeHref(only.envelopeId));
    return done;
  };

  async function saveAndExit() {
    if (!(await draft.save(documents.keepWording()))) return;
    toast("Draft saved. Find it under Saved drafts on Generate documents.");
    router.push("/documents/generated");
  }

  function discarded() {
    setDraftId(null);
    documents.forget(() => true);
    change(() => ({ ...opened, step: 1 }));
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

  const made = batch.rows !== null;
  const steps: StepperStep[] = [
    { n: 1, label: "Documents", disabled: busy || made, disabledReason: "The documents are made" },
    { n: 2, label: "Companies", disabled: busy || made || state.templateIds.length === 0, disabledReason: made ? "The documents are made" : "Add a document first" },
    { n: 3, label: "Fill in and edit", disabled: !ready || (state.step !== 3 && busy) },
  ];

  const { main, nav }: { main: ReactNode; nav: Pick<WizardNavProps, "onBack" | "reason" | "info" | "primary"> | null } = (() => {
    // Afterwards there is no step to go back to or on to: what comes next is in the head of the card.
    if (batch.rows) {
      return {
        main: <BatchResultCard rows={batch.rows} slow={slow} finished={finished} batchId={batch.batchId} unopened={batch.unopened} onRetry={(row) => void batch.retry(row)} envelopes={canSend ? { rows: envelopes.rows, busy: envelopes.busy, make: (ids, how) => void makeEnvelopes(ids, how), aiOn } : null} />,
        nav: null,
      };
    }
    if (state.step === 1) {
      return {
        main: (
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
        ),
        nav: {
          reason: state.templateIds.length === 0 ? "Add at least one document to continue." : null,
          info: batchCountText(1, chosenTemplates.length, 0),
          primary: { label: "Next: companies", shortLabel: "Next", onClick: next },
        },
      };
    }
    if (state.step === 2 || !at) {
      return {
        main: (
          <WizardCompanyStep
            companies={companies}
            selectedIds={state.companyIds}
            query={state.companyQuery}
            templateCount={state.templateIds.length}
            onToggle={(id) => choose((now) => toggleCompany(now, id))}
            onQuery={(companyQuery) => update({ companyQuery })}
          />
        ),
        nav: {
          onBack: back,
          reason: state.companyIds.length === 0 ? "Add at least one company to continue." : limitProblem,
          info: batchCountText(2, chosenTemplates.length, state.companyIds.length),
          primary: { label: "Next: fill in and edit", shortLabel: "Next", onClick: next },
        },
      };
    }
    const blockers = setupBlockers(state, documents.companies, companyName);
    const all = state.companyIds.flatMap((companyId) => state.templateIds.map((templateId) => ({ companyId, templateId })));
    const blanks = state.companyIds.flatMap((id) => documents.companies[id]?.documents ?? []).reduce((sum, one) => sum + documentBlanks(one.live), 0);
    return {
      main: <FillStep at={at} onAt={setWanted} state={state} latest={latest} change={change} documents={documents} templateName={templateName} companyName={companyName} userId={userId} busy={busy} />,
      nav: {
        onBack: busy ? undefined : back,
        reason: blockers.length > 0 ? "Fix this first: " + blockers[0] + (blockers.length > 1 ? " And " + (blockers.length - 1) + " more." : "") : null,
        info: busy ? "Checking everything once more…" : beforeGenerateText({ documents: count, blanks, unopened: all.filter((one) => documents.viewOf(one).view === "new").length }),
        primary: { label: busy ? "Checking…" : "Generate", shortLabel: busy ? "Checking…" : "Generate", onClick: () => void batch.create(), disabled: busy || draft.saving },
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
        subtitle={made ? undefined : state.step === 1 ? "Choose the documents" : state.step === 2 ? "Choose who they are for" : "Fill in the documents as they will be, and change any wording"}
      />
      {resume?.gone?.length && !batch.rows ? (
        <p className="foot-note" role="status">
          {goneTemplatesText(resume.gone)} Taken out of this draft; the rest is kept.
        </p>
      ) : null}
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
      {nav ? (
        <WizardNav
          {...nav}
          note={draft.note}
          noteFailed={draft.failed}
          discard={draftId ? <DiscardBatchDraftButton draftId={draftId} disabled={busy || draft.saving} onDiscarded={discarded} /> : null}
          saveExit={{
            onClick: saveAndExit,
            disabled: busy || draft.saving || state.templateIds.length === 0,
            title: state.templateIds.length === 0 ? "Add a document first, then save the draft." : undefined,
          }}
        />
      ) : null}
    </>
  );
}
